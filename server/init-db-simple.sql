-- 簡化的數據庫初始化腳本（用於 UAT 測試）

-- 啟用 UUID 擴展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 用戶表
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone_number VARCHAR(20) UNIQUE,
    user_type VARCHAR(10) NOT NULL CHECK (user_type IN ('employer', 'helper')),
    facebook_id VARCHAR(100) UNIQUE,
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login_at TIMESTAMP WITH TIME ZONE
);

-- 僱主檔案表
CREATE TABLE IF NOT EXISTS employer_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    company_name VARCHAR(255),
    contact_person VARCHAR(100),
    address TEXT,
    preferences JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 外傭檔案表
CREATE TABLE IF NOT EXISTS helper_profiles (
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
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 訊息表
CREATE TABLE IF NOT EXISTS messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    from_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    to_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    message_type VARCHAR(20) DEFAULT 'text',
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    read_at TIMESTAMP WITH TIME ZONE
);

-- 插入測試數據
INSERT INTO users (phone_number, user_type, is_verified) 
VALUES 
    ('+852-1234-5678', 'employer', true),
    ('+63-987-654-321', 'helper', true)
ON CONFLICT (phone_number) DO NOTHING;

-- 獲取用戶 ID
DO $$
DECLARE
    employer_id UUID;
    helper_id UUID;
BEGIN
    SELECT id INTO employer_id FROM users WHERE phone_number = '+852-1234-5678';
    SELECT id INTO helper_id FROM users WHERE phone_number = '+63-987-654-321';
    
    -- 插入僱主檔案
    INSERT INTO employer_profiles (user_id, company_name, contact_person)
    VALUES (employer_id, '測試公司', '張先生')
    ON CONFLICT (user_id) DO NOTHING;
    
    -- 插入外傭檔案
    INSERT INTO helper_profiles (user_id, name, age, nationality, years_of_experience)
    VALUES (helper_id, 'Maria Santos', 28, 'Philippines', 5)
    ON CONFLICT (user_id) DO NOTHING;
END $$;

SELECT 'Database initialized successfully!' AS status;
