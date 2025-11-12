-- 擴展資料模型支援新功能
-- 包含：AI 性格分析、動態表單、多語言內容管理、IP 地理定位

-- AI 性格分析相關表

-- MBTI 性格測驗結果表
CREATE TABLE personality_assessments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assessment_type VARCHAR(20) DEFAULT 'mbti' CHECK (assessment_type IN ('mbti', 'big5', 'custom')),
    personality_type VARCHAR(10), -- 例如: ENFP, INTJ 等
    traits JSONB DEFAULT '{}', -- 詳細特質分數
    compatibility_scores JSONB DEFAULT '{}', -- 與其他性格類型的相容性分數
    assessment_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 性格相容性規則表
CREATE TABLE personality_compatibility_rules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    personality_type_1 VARCHAR(10) NOT NULL,
    personality_type_2 VARCHAR(10) NOT NULL,
    compatibility_score DECIMAL(3,2) CHECK (compatibility_score >= 0 AND compatibility_score <= 1),
    compatibility_description TEXT,
    working_tips TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- 確保每對性格類型組合唯一
    UNIQUE(personality_type_1, personality_type_2)
);

-- 動態表單系統

-- 動態表單定義表
CREATE TABLE dynamic_forms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    form_name VARCHAR(100) NOT NULL,
    form_type VARCHAR(50) NOT NULL CHECK (form_type IN ('helper_profile', 'employer_preferences', 'custom')),
    target_user_type VARCHAR(10) CHECK (target_user_type IN ('employer', 'helper', 'both')),
    is_active BOOLEAN DEFAULT TRUE,
    version INTEGER DEFAULT 1,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 動態表單欄位表
CREATE TABLE dynamic_form_fields (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    form_id UUID NOT NULL REFERENCES dynamic_forms(id) ON DELETE CASCADE,
    field_name VARCHAR(100) NOT NULL,
    field_type VARCHAR(50) NOT NULL CHECK (field_type IN ('text', 'number', 'select', 'multiselect', 'checkbox', 'radio', 'textarea', 'date', 'file')),
    field_label JSONB NOT NULL, -- 多語言標籤 {"zh": "姓名", "en": "Name"}
    field_options JSONB, -- 選項值 (用於 select, radio 等)
    validation_rules JSONB DEFAULT '{}', -- 驗證規則
    is_required BOOLEAN DEFAULT FALSE,
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 動態表單回答表
CREATE TABLE dynamic_form_responses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    form_id UUID NOT NULL REFERENCES dynamic_forms(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    field_id UUID NOT NULL REFERENCES dynamic_form_fields(id) ON DELETE CASCADE,
    response_value JSONB, -- 儲存各種類型的回答值
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- 確保每個用戶對每個欄位只有一個最新回答
    UNIQUE(form_id, user_id, field_id)
);

-- 多語言內容管理系統

-- 支援的語言表
CREATE TABLE supported_languages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    language_code VARCHAR(10) NOT NULL UNIQUE, -- zh-TW, en-US, id-ID 等
    language_name VARCHAR(100) NOT NULL,
    native_name VARCHAR(100) NOT NULL, -- 該語言的本地名稱
    is_default BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 多語言內容表
CREATE TABLE multilingual_contents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    content_key VARCHAR(255) NOT NULL, -- 內容識別鍵，例如 'skill.cooking'
    content_type VARCHAR(50) NOT NULL CHECK (content_type IN ('label', 'option', 'message', 'description', 'help_text')),
    language_code VARCHAR(10) NOT NULL REFERENCES supported_languages(language_code),
    content_value TEXT NOT NULL,
    context_info JSONB, -- 額外的上下文資訊
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- 確保每個內容鍵在每種語言中唯一
    UNIQUE(content_key, language_code)
);

-- 用戶語言偏好表
CREATE TABLE user_language_preferences (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    preferred_language VARCHAR(10) NOT NULL REFERENCES supported_languages(language_code),
    fallback_language VARCHAR(10) REFERENCES supported_languages(language_code),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- IP 地理定位和位置記錄

-- IP 地理定位記錄表
CREATE TABLE ip_geolocation_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    ip_address INET NOT NULL,
    country_code VARCHAR(2),
    country_name VARCHAR(100),
    region VARCHAR(100),
    city VARCHAR(100),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    timezone VARCHAR(50),
    isp VARCHAR(255),
    accuracy_radius INTEGER, -- 準確度半徑（公里）
    is_vpn BOOLEAN DEFAULT FALSE,
    is_proxy BOOLEAN DEFAULT FALSE,
    recorded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- 為查詢優化建立索引
    INDEX idx_ip_geolocation_user_id (user_id),
    INDEX idx_ip_geolocation_recorded_at (recorded_at),
    INDEX idx_ip_geolocation_country (country_code)
);

-- 用戶位置歷史表
CREATE TABLE user_location_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    location_type VARCHAR(20) DEFAULT 'ip_based' CHECK (location_type IN ('ip_based', 'gps', 'manual', 'inferred')),
    country_code VARCHAR(2),
    region VARCHAR(100),
    city VARCHAR(100),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    accuracy_level VARCHAR(20) DEFAULT 'city' CHECK (accuracy_level IN ('country', 'region', 'city', 'precise')),
    confidence_score DECIMAL(3,2) CHECK (confidence_score >= 0 AND confidence_score <= 1),
    source_info JSONB, -- 來源資訊（IP、GPS 設備等）
    recorded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_current BOOLEAN DEFAULT FALSE,
    
    INDEX idx_user_location_user_id (user_id),
    INDEX idx_user_location_recorded_at (recorded_at),
    INDEX idx_user_location_current (user_id, is_current) WHERE is_current = TRUE
);

-- 擴展現有的 helper_profiles 表以支援新功能
ALTER TABLE helper_profiles ADD COLUMN IF NOT EXISTS personality_type VARCHAR(10);
ALTER TABLE helper_profiles ADD COLUMN IF NOT EXISTS personality_traits JSONB DEFAULT '{}';
ALTER TABLE helper_profiles ADD COLUMN IF NOT EXISTS dynamic_form_data JSONB DEFAULT '{}';
ALTER TABLE helper_profiles ADD COLUMN IF NOT EXISTS preferred_work_locations TEXT[] DEFAULT '{}';

-- 擴展現有的 employer_profiles 表以支援新功能  
ALTER TABLE employer_profiles ADD COLUMN IF NOT EXISTS personality_preferences JSONB DEFAULT '{}';
ALTER TABLE employer_profiles ADD COLUMN IF NOT EXISTS location_requirements JSONB DEFAULT '{}';
ALTER TABLE employer_profiles ADD COLUMN IF NOT EXISTS dynamic_form_data JSONB DEFAULT '{}';

-- 建立索引以提升查詢效能

-- 性格分析相關索引
CREATE INDEX idx_personality_assessments_user_id ON personality_assessments(user_id);
CREATE INDEX idx_personality_assessments_type ON personality_assessments(personality_type);
CREATE INDEX idx_personality_assessments_active ON personality_assessments(user_id, is_active) WHERE is_active = TRUE;

CREATE INDEX idx_personality_compatibility_type1 ON personality_compatibility_rules(personality_type_1);
CREATE INDEX idx_personality_compatibility_type2 ON personality_compatibility_rules(personality_type_2);

-- 動態表單相關索引
CREATE INDEX idx_dynamic_forms_type ON dynamic_forms(form_type);
CREATE INDEX idx_dynamic_forms_active ON dynamic_forms(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_dynamic_forms_user_type ON dynamic_forms(target_user_type);

CREATE INDEX idx_dynamic_form_fields_form_id ON dynamic_form_fields(form_id);
CREATE INDEX idx_dynamic_form_fields_order ON dynamic_form_fields(form_id, display_order);
CREATE INDEX idx_dynamic_form_fields_active ON dynamic_form_fields(form_id, is_active) WHERE is_active = TRUE;

CREATE INDEX idx_dynamic_form_responses_user ON dynamic_form_responses(user_id);
CREATE INDEX idx_dynamic_form_responses_form ON dynamic_form_responses(form_id);
CREATE INDEX idx_dynamic_form_responses_field ON dynamic_form_responses(field_id);

-- 多語言內容相關索引
CREATE INDEX idx_supported_languages_code ON supported_languages(language_code);
CREATE INDEX idx_supported_languages_active ON supported_languages(is_active) WHERE is_active = TRUE;

CREATE INDEX idx_multilingual_contents_key ON multilingual_contents(content_key);
CREATE INDEX idx_multilingual_contents_language ON multilingual_contents(language_code);
CREATE INDEX idx_multilingual_contents_type ON multilingual_contents(content_type);
CREATE INDEX idx_multilingual_contents_key_lang ON multilingual_contents(content_key, language_code);

-- 地理定位相關索引
CREATE INDEX idx_ip_geolocation_ip ON ip_geolocation_records(ip_address);
CREATE INDEX idx_ip_geolocation_country ON ip_geolocation_records(country_code);

CREATE INDEX idx_user_location_country ON user_location_history(country_code);
CREATE INDEX idx_user_location_city ON user_location_history(city);

-- 新增的 helper_profiles 欄位索引
CREATE INDEX idx_helper_profiles_personality ON helper_profiles(personality_type) WHERE personality_type IS NOT NULL;
CREATE INDEX idx_helper_profiles_work_locations ON helper_profiles USING GIN(preferred_work_locations);

-- 建立更新時間觸發器
CREATE TRIGGER update_personality_assessments_updated_at BEFORE UPDATE ON personality_assessments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_dynamic_forms_updated_at BEFORE UPDATE ON dynamic_forms
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_dynamic_form_fields_updated_at BEFORE UPDATE ON dynamic_form_fields
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_multilingual_contents_updated_at BEFORE UPDATE ON multilingual_contents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_language_preferences_updated_at BEFORE UPDATE ON user_language_preferences
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 付費解鎖聯繫方式記錄表
CREATE TABLE contact_unlock_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    helper_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subscription_id UUID NOT NULL REFERENCES user_subscriptions(id) ON DELETE CASCADE,
    contact_method VARCHAR(20) DEFAULT 'phone' CHECK (contact_method IN ('phone', 'email', 'whatsapp')),
    unlocked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- 確保每個訂閱期間內，每個僱主對每個外傭只能解鎖一次
    UNIQUE(employer_id, helper_id, subscription_id)
);

-- 隱私同意管理表
CREATE TABLE privacy_consents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    consent_type VARCHAR(50) NOT NULL CHECK (consent_type IN ('location_tracking', 'personality_analysis', 'data_analytics')),
    is_granted BOOLEAN NOT NULL,
    granted_at TIMESTAMP WITH TIME ZONE,
    revoked_at TIMESTAMP WITH TIME ZONE,
    policy_version VARCHAR(20) NOT NULL DEFAULT '1.0',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- 確保每個用戶對每種同意類型只有一個最新記錄
    UNIQUE(user_id, consent_type)
);

-- 建立索引
CREATE INDEX idx_contact_unlock_employer ON contact_unlock_records(employer_id);
CREATE INDEX idx_contact_unlock_helper ON contact_unlock_records(helper_id);
CREATE INDEX idx_contact_unlock_subscription ON contact_unlock_records(subscription_id);
CREATE INDEX idx_contact_unlock_active ON contact_unlock_records(employer_id, is_active) WHERE is_active = TRUE;

CREATE INDEX idx_privacy_consents_user ON privacy_consents(user_id);
CREATE INDEX idx_privacy_consents_type ON privacy_consents(consent_type);
CREATE INDEX idx_privacy_consents_granted ON privacy_consents(user_id, consent_type, is_granted);

-- 建立更新時間觸發器
CREATE TRIGGER update_privacy_consents_updated_at BEFORE UPDATE ON privacy_consents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 插入預設的支援語言（統一配置）
INSERT INTO supported_languages (language_code, language_name, native_name, is_default, is_active) VALUES
('zh-TW', 'Traditional Chinese', '繁體中文', TRUE, TRUE),
('en-US', 'English (US)', 'English', FALSE, TRUE),
('id-ID', 'Indonesian', 'Bahasa Indonesia', FALSE, TRUE),
('th-TH', 'Thai', 'ไทย', FALSE, TRUE),
('vi-VN', 'Vietnamese', 'Tiếng Việt', FALSE, TRUE),
('my-MM', 'Myanmar', 'မြန်မာ', FALSE, TRUE);

-- 插入預設的 MBTI 性格相容性規則（部分範例）
INSERT INTO personality_compatibility_rules (personality_type_1, personality_type_2, compatibility_score, compatibility_description, working_tips) VALUES
('ENFP', 'INTJ', 0.85, '創意與策略的完美結合', '外傭的創意和熱情能激發僱主的創新思維，而僱主的規劃能力能幫助外傭更有條理地工作'),
('ESFJ', 'ISTJ', 0.90, '服務導向與穩定可靠的絕佳搭配', '雙方都重視責任感和細節，能建立穩定和諧的工作關係'),
('ENFJ', 'ISFP', 0.80, '關懷他人與溫和體貼的和諧組合', '外傭的同理心和僱主的領導能力能創造溫暖的家庭環境'),
('ESTP', 'ISFJ', 0.75, '行動力與細心照顧的互補關係', '外傭的實際行動能力配合僱主的細心規劃，工作效率高'),
('INFP', 'ESTJ', 0.70, '理想主義與實務導向的平衡', '需要更多溝通和理解，但能互相學習和成長');

-- 插入一些基本的多語言內容
INSERT INTO multilingual_contents (content_key, content_type, language_code, content_value) VALUES
-- 技能相關
('skill.cooking', 'option', 'zh-TW', '烹飪'),
('skill.cooking', 'option', 'en-US', 'Cooking'),
('skill.cooking', 'option', 'id-ID', 'Memasak'),
('skill.cleaning', 'option', 'zh-TW', '清潔'),
('skill.cleaning', 'option', 'en-US', 'Cleaning'),
('skill.cleaning', 'option', 'id-ID', 'Membersihkan'),
('skill.childcare', 'option', 'zh-TW', '照顧兒童'),
('skill.childcare', 'option', 'en-US', 'Childcare'),
('skill.childcare', 'option', 'id-ID', 'Perawatan Anak'),
('skill.eldercare', 'option', 'zh-TW', '照顧長者'),
('skill.eldercare', 'option', 'en-US', 'Eldercare'),
('skill.eldercare', 'option', 'id-ID', 'Perawatan Lansia'),

-- 國籍相關
('nationality.indonesia', 'option', 'zh-TW', '印尼'),
('nationality.indonesia', 'option', 'en-US', 'Indonesia'),
('nationality.indonesia', 'option', 'id-ID', 'Indonesia'),
('nationality.philippines', 'option', 'zh-TW', '菲律賓'),
('nationality.philippines', 'option', 'en-US', 'Philippines'),
('nationality.philippines', 'option', 'id-ID', 'Filipina'),
('nationality.thailand', 'option', 'zh-TW', '泰國'),
('nationality.thailand', 'option', 'en-US', 'Thailand'),
('nationality.thailand', 'option', 'id-ID', 'Thailand'),

-- 語言相關
('language.chinese', 'option', 'zh-TW', '中文'),
('language.chinese', 'option', 'en-US', 'Chinese'),
('language.chinese', 'option', 'id-ID', 'Bahasa Cina'),
('language.english', 'option', 'zh-TW', '英文'),
('language.english', 'option', 'en-US', 'English'),
('language.english', 'option', 'id-ID', 'Bahasa Inggris'),
('language.indonesian', 'option', 'zh-TW', '印尼文'),
('language.indonesian', 'option', 'en-US', 'Indonesian'),
('language.indonesian', 'option', 'id-ID', 'Bahasa Indonesia');