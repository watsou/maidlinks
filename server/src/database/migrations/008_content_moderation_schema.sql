-- 內容審核系統資料表

-- 訊息舉報表
CREATE TABLE IF NOT EXISTS message_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  reporter_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason VARCHAR(100) NOT NULL, -- 舉報原因：spam, harassment, inappropriate, contact_info, other
  description TEXT, -- 詳細描述
  status VARCHAR(20) NOT NULL DEFAULT 'pending', -- pending, reviewed, resolved, dismissed
  reviewed_by UUID REFERENCES users(id), -- 審核者
  reviewed_at TIMESTAMP,
  admin_notes TEXT, -- 管理員備註
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  
  -- 防止重複舉報
  UNIQUE(message_id, reporter_id)
);

-- 審核規則表（敏感詞、過濾規則等）
CREATE TABLE IF NOT EXISTS moderation_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_type VARCHAR(50) NOT NULL, -- sensitive_word, blocked_pattern, custom_rule
  word_text VARCHAR(255), -- 敏感詞文字
  pattern_regex TEXT, -- 正則表達式模式
  severity VARCHAR(20) DEFAULT 'medium', -- low, medium, high, critical
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  
  -- 確保同類型的規則不重複
  UNIQUE(rule_type, word_text)
);

-- 內容審核日誌表
CREATE TABLE IF NOT EXISTS moderation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID REFERENCES messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action VARCHAR(50) NOT NULL, -- blocked, filtered, flagged, allowed
  violation_type VARCHAR(100), -- contact_info, profanity, sensitive_word
  detected_content TEXT, -- 檢測到的違規內容
  filtered_content TEXT, -- 過濾後的內容
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- 建立索引以提升查詢效能
CREATE INDEX IF NOT EXISTS idx_message_reports_status ON message_reports(status);
CREATE INDEX IF NOT EXISTS idx_message_reports_message_id ON message_reports(message_id);
CREATE INDEX IF NOT EXISTS idx_message_reports_reporter_id ON message_reports(reporter_id);
CREATE INDEX IF NOT EXISTS idx_message_reports_created_at ON message_reports(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_moderation_rules_type ON moderation_rules(rule_type);
CREATE INDEX IF NOT EXISTS idx_moderation_rules_active ON moderation_rules(is_active);

CREATE INDEX IF NOT EXISTS idx_moderation_logs_message_id ON moderation_logs(message_id);
CREATE INDEX IF NOT EXISTS idx_moderation_logs_user_id ON moderation_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_moderation_logs_action ON moderation_logs(action);
CREATE INDEX IF NOT EXISTS idx_moderation_logs_created_at ON moderation_logs(created_at DESC);

-- 插入預設的審核規則
INSERT INTO moderation_rules (rule_type, word_text, severity, is_active) VALUES
  ('sensitive_word', '詐騙', 'high', true),
  ('sensitive_word', '騙子', 'high', true),
  ('sensitive_word', '假的', 'medium', true),
  ('sensitive_word', 'scam', 'high', true),
  ('sensitive_word', 'fraud', 'high', true)
ON CONFLICT (rule_type, word_text) DO NOTHING;

-- 更新時間戳觸發器
CREATE OR REPLACE FUNCTION update_moderation_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_message_reports_timestamp
  BEFORE UPDATE ON message_reports
  FOR EACH ROW
  EXECUTE FUNCTION update_moderation_timestamp();

CREATE TRIGGER update_moderation_rules_timestamp
  BEFORE UPDATE ON moderation_rules
  FOR EACH ROW
  EXECUTE FUNCTION update_moderation_timestamp();
