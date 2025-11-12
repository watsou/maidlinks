-- System Settings Management Schema
-- This migration creates tables for system settings, moderation rules, and multilingual content

-- System Settings Table
CREATE TABLE IF NOT EXISTS system_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key VARCHAR(255) UNIQUE NOT NULL,
    value TEXT NOT NULL,
    category VARCHAR(50) NOT NULL CHECK (category IN ('website', 'moderation', 'multilingual', 'general')),
    description TEXT,
    data_type VARCHAR(20) NOT NULL CHECK (data_type IN ('string', 'number', 'boolean', 'json')),
    is_public BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- System Settings Change Log
CREATE TABLE IF NOT EXISTS system_settings_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key VARCHAR(255) NOT NULL,
    old_value TEXT,
    new_value TEXT NOT NULL,
    updated_by VARCHAR(255),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (setting_key) REFERENCES system_settings(key) ON DELETE CASCADE
);

-- Moderation Rules Table
CREATE TABLE IF NOT EXISTS moderation_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type VARCHAR(50) NOT NULL CHECK (type IN ('sensitive_word', 'contact_info', 'spam_pattern')),
    pattern TEXT NOT NULL,
    action VARCHAR(20) NOT NULL CHECK (action IN ('block', 'flag', 'replace')),
    replacement TEXT,
    is_active BOOLEAN DEFAULT true,
    severity VARCHAR(10) NOT NULL CHECK (severity IN ('low', 'medium', 'high')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Multilingual Content Table
CREATE TABLE IF NOT EXISTS multilingual_content (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_key VARCHAR(255) NOT NULL,
    language VARCHAR(10) NOT NULL,
    content TEXT NOT NULL,
    content_type VARCHAR(20) NOT NULL CHECK (content_type IN ('text', 'html', 'json')),
    category VARCHAR(100) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(content_key, language)
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_system_settings_category ON system_settings(category);
CREATE INDEX IF NOT EXISTS idx_system_settings_public ON system_settings(is_public);
CREATE INDEX IF NOT EXISTS idx_moderation_rules_type ON moderation_rules(type);
CREATE INDEX IF NOT EXISTS idx_moderation_rules_active ON moderation_rules(is_active);
CREATE INDEX IF NOT EXISTS idx_multilingual_content_key ON multilingual_content(content_key);
CREATE INDEX IF NOT EXISTS idx_multilingual_content_language ON multilingual_content(language);
CREATE INDEX IF NOT EXISTS idx_multilingual_content_category ON multilingual_content(category);

-- Insert default system settings
INSERT INTO system_settings (key, value, category, description, data_type, is_public) VALUES
('site_name', 'MaidLinks', 'website', 'Website name displayed in header', 'string', true),
('site_description', '專業外傭中介平台', 'website', 'Website description for SEO', 'string', true),
('max_photos_per_profile', '10', 'website', 'Maximum photos allowed per helper profile', 'number', true),
('max_file_size_mb', '5', 'website', 'Maximum file size in MB for uploads', 'number', true),
('enable_content_moderation', 'true', 'moderation', 'Enable automatic content moderation', 'boolean', false),
('auto_approve_helpers', 'false', 'moderation', 'Automatically approve new helper registrations', 'boolean', false),
('supported_languages', '["zh-TW", "en", "id", "th", "vi", "my"]', 'multilingual', 'List of supported platform languages', 'json', true),
('default_language', 'zh-TW', 'multilingual', 'Default platform language', 'string', true),
('contact_email', 'support@maidlinks.com', 'website', 'Contact email for support', 'string', true),
('maintenance_mode', 'false', 'general', 'Enable maintenance mode', 'boolean', false)
ON CONFLICT (key) DO NOTHING;

-- Insert default moderation rules
INSERT INTO moderation_rules (type, pattern, action, replacement, severity) VALUES
('contact_info', '\b\d{8,15}\b', 'block', '[聯繫方式已隱藏]', 'high'),
('contact_info', '\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b', 'block', '[電子郵件已隱藏]', 'high'),
('contact_info', '(whatsapp|wechat|line|telegram)', 'block', '[通訊軟體已隱藏]', 'high'),
('sensitive_word', '(私下|私聊|加我|聯絡我)', 'flag', NULL, 'medium'),
('sensitive_word', '(詐騙|騙子|假的)', 'flag', NULL, 'high'),
('spam_pattern', '(.)\1{4,}', 'flag', NULL, 'low'),
('spam_pattern', '[!@#$%^&*]{3,}', 'replace', '***', 'low')
ON CONFLICT DO NOTHING;

-- Insert default multilingual content
INSERT INTO multilingual_content (content_key, language, content, content_type, category) VALUES
-- Navigation
('nav.home', 'zh-TW', '首頁', 'text', 'navigation'),
('nav.home', 'en', 'Home', 'text', 'navigation'),
('nav.search', 'zh-TW', '搜尋外傭', 'text', 'navigation'),
('nav.search', 'en', 'Search Helpers', 'text', 'navigation'),
('nav.profile', 'zh-TW', '個人檔案', 'text', 'navigation'),
('nav.profile', 'en', 'Profile', 'text', 'navigation'),
('nav.messages', 'zh-TW', '訊息', 'text', 'navigation'),
('nav.messages', 'en', 'Messages', 'text', 'navigation'),

-- Common buttons
('button.save', 'zh-TW', '儲存', 'text', 'buttons'),
('button.save', 'en', 'Save', 'text', 'buttons'),
('button.cancel', 'zh-TW', '取消', 'text', 'buttons'),
('button.cancel', 'en', 'Cancel', 'text', 'buttons'),
('button.edit', 'zh-TW', '編輯', 'text', 'buttons'),
('button.edit', 'en', 'Edit', 'text', 'buttons'),
('button.delete', 'zh-TW', '刪除', 'text', 'buttons'),
('button.delete', 'en', 'Delete', 'text', 'buttons'),

-- Form labels
('form.name', 'zh-TW', '姓名', 'text', 'forms'),
('form.name', 'en', 'Name', 'text', 'forms'),
('form.age', 'zh-TW', '年齡', 'text', 'forms'),
('form.age', 'en', 'Age', 'text', 'forms'),
('form.nationality', 'zh-TW', '國籍', 'text', 'forms'),
('form.nationality', 'en', 'Nationality', 'text', 'forms'),
('form.experience', 'zh-TW', '工作經驗', 'text', 'forms'),
('form.experience', 'en', 'Work Experience', 'text', 'forms'),

-- Error messages
('error.required_field', 'zh-TW', '此欄位為必填', 'text', 'errors'),
('error.required_field', 'en', 'This field is required', 'text', 'errors'),
('error.invalid_email', 'zh-TW', '電子郵件格式不正確', 'text', 'errors'),
('error.invalid_email', 'en', 'Invalid email format', 'text', 'errors'),
('error.invalid_phone', 'zh-TW', '電話號碼格式不正確', 'text', 'errors'),
('error.invalid_phone', 'en', 'Invalid phone number format', 'text', 'errors')
ON CONFLICT (content_key, language) DO NOTHING;

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply triggers
CREATE TRIGGER update_system_settings_updated_at BEFORE UPDATE ON system_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_moderation_rules_updated_at BEFORE UPDATE ON moderation_rules FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_multilingual_content_updated_at BEFORE UPDATE ON multilingual_content FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();