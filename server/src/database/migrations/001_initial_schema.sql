-- 建立外傭中介平台資料庫 Schema

-- 啟用 UUID 擴展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 用戶表
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone_number VARCHAR(20) UNIQUE,
    user_type VARCHAR(10) NOT NULL CHECK (user_type IN ('employer', 'helper')),
    facebook_id VARCHAR(100) UNIQUE,
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login_at TIMESTAMP WITH TIME ZONE,
    
    -- 確保至少有一種登入方式
    CONSTRAINT user_login_method CHECK (
        phone_number IS NOT NULL OR facebook_id IS NOT NULL
    )
);

-- 僱主檔案表
CREATE TABLE employer_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    company_name VARCHAR(255),
    contact_person VARCHAR(100),
    address TEXT,
    preferences JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 外傭檔案表
CREATE TABLE helper_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    age INTEGER CHECK (age >= 18 AND age <= 65),
    nationality VARCHAR(50),
    languages TEXT[] DEFAULT '{}',
    years_of_experience INTEGER DEFAULT 0,
    skills TEXT[] DEFAULT '{}',
    bio TEXT,
    hourly_rate DECIMAL(10,2),
    availability TEXT,
    reply_rate DECIMAL(5,2) DEFAULT 0.0,
    verification_status JSONB DEFAULT '{"identity": false, "workExperience": false, "references": false, "backgroundCheck": false}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 工作經驗表
CREATE TABLE job_histories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    helper_id UUID NOT NULL REFERENCES helper_profiles(user_id) ON DELETE CASCADE,
    employer VARCHAR(255) NOT NULL,
    position VARCHAR(100) NOT NULL,
    responsibilities TEXT[] DEFAULT '{}',
    start_date DATE NOT NULL,
    end_date DATE,
    duration_months INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 照片表
CREATE TABLE photos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    filename VARCHAR(255) NOT NULL,
    url TEXT NOT NULL,
    is_profile_photo BOOLEAN DEFAULT FALSE,
    file_size INTEGER,
    mime_type VARCHAR(50),
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 文件表
CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    document_type VARCHAR(50) NOT NULL CHECK (document_type IN ('passport', 'id_card', 'work_permit', 'certificate')),
    filename VARCHAR(255) NOT NULL,
    url TEXT NOT NULL,
    ocr_data JSONB,
    verification_status VARCHAR(20) DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
    file_size INTEGER,
    mime_type VARCHAR(50),
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    verified_at TIMESTAMP WITH TIME ZONE
);

-- 訊息表
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    from_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    to_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    message_type VARCHAR(20) DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'document')),
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    read_at TIMESTAMP WITH TIME ZONE,
    
    -- 防止自己發訊息給自己
    CONSTRAINT no_self_message CHECK (from_user_id != to_user_id)
);

-- 聯繫記錄表
CREATE TABLE contact_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employer_id UUID NOT NULL REFERENCES employer_profiles(user_id) ON DELETE CASCADE,
    helper_id UUID NOT NULL REFERENCES helper_profiles(user_id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'contacted' CHECK (status IN ('contacted', 'replied', 'hired', 'declined')),
    contacted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- 防止重複聯繫記錄
    UNIQUE(employer_id, helper_id)
);

-- 驗證碼表 (用於 WhatsApp 驗證)
CREATE TABLE verification_codes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone_number VARCHAR(20) NOT NULL,
    code VARCHAR(6) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used_at TIMESTAMP WITH TIME ZONE,
    attempts INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- 確保未使用的驗證碼唯一性
    UNIQUE(phone_number, code) WHERE used_at IS NULL
);

-- 建立索引以提升查詢效能
CREATE INDEX idx_users_phone_number ON users(phone_number);
CREATE INDEX idx_users_facebook_id ON users(facebook_id);
CREATE INDEX idx_users_user_type ON users(user_type);
CREATE INDEX idx_users_created_at ON users(created_at);

CREATE INDEX idx_helper_profiles_nationality ON helper_profiles(nationality);
CREATE INDEX idx_helper_profiles_experience ON helper_profiles(years_of_experience);
CREATE INDEX idx_helper_profiles_reply_rate ON helper_profiles(reply_rate);
CREATE INDEX idx_helper_profiles_skills ON helper_profiles USING GIN(skills);
CREATE INDEX idx_helper_profiles_languages ON helper_profiles USING GIN(languages);

CREATE INDEX idx_job_histories_helper_id ON job_histories(helper_id);
CREATE INDEX idx_job_histories_start_date ON job_histories(start_date);

CREATE INDEX idx_photos_user_id ON photos(user_id);
CREATE INDEX idx_photos_is_profile ON photos(is_profile_photo);

CREATE INDEX idx_documents_user_id ON documents(user_id);
CREATE INDEX idx_documents_type ON documents(document_type);
CREATE INDEX idx_documents_status ON documents(verification_status);

CREATE INDEX idx_messages_from_user ON messages(from_user_id);
CREATE INDEX idx_messages_to_user ON messages(to_user_id);
CREATE INDEX idx_messages_sent_at ON messages(sent_at);
CREATE INDEX idx_messages_conversation ON messages(from_user_id, to_user_id, sent_at);

CREATE INDEX idx_contact_records_employer ON contact_records(employer_id);
CREATE INDEX idx_contact_records_helper ON contact_records(helper_id);
CREATE INDEX idx_contact_records_status ON contact_records(status);

CREATE INDEX idx_verification_codes_phone ON verification_codes(phone_number);
CREATE INDEX idx_verification_codes_expires ON verification_codes(expires_at);

-- 建立更新時間觸發器函數
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 為需要的表建立更新時間觸發器
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_employer_profiles_updated_at BEFORE UPDATE ON employer_profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_helper_profiles_updated_at BEFORE UPDATE ON helper_profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_contact_records_updated_at BEFORE UPDATE ON contact_records
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();