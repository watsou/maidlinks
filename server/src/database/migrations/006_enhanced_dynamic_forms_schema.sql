-- 增強動態表單系統的資料庫 Schema

-- 為 dynamic_forms 表添加新欄位
ALTER TABLE dynamic_forms 
ADD COLUMN IF NOT EXISTS parent_form_id UUID REFERENCES dynamic_forms(id),
ADD COLUMN IF NOT EXISTS version_notes TEXT,
ADD COLUMN IF NOT EXISTS published_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS layout JSONB DEFAULT '{}';

-- 為 dynamic_form_fields 表添加新欄位
ALTER TABLE dynamic_form_fields 
ADD COLUMN IF NOT EXISTS conditional_logic JSONB DEFAULT '[]',
ADD COLUMN IF NOT EXISTS dependencies JSONB DEFAULT '[]',
ADD COLUMN IF NOT EXISTS width VARCHAR(20) DEFAULT 'full' CHECK (width IN ('full', 'half', 'third', 'quarter')),
ADD COLUMN IF NOT EXISTS placeholder JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS help_text JSONB DEFAULT '{}';

-- 更新欄位類型檢查約束以支援新的欄位類型
ALTER TABLE dynamic_form_fields 
DROP CONSTRAINT IF EXISTS dynamic_form_fields_field_type_check;

ALTER TABLE dynamic_form_fields 
ADD CONSTRAINT dynamic_form_fields_field_type_check 
CHECK (field_type IN (
  'text', 'number', 'select', 'multiselect', 'checkbox', 'radio', 
  'textarea', 'date', 'file', 'rating', 'slider', 'color', 
  'url', 'email', 'phone'
));

-- 建立表單模板表
CREATE TABLE IF NOT EXISTS form_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_name VARCHAR(255) NOT NULL,
    template_description TEXT,
    category VARCHAR(100) DEFAULT 'general',
    template_data JSONB NOT NULL,
    preview_image_url TEXT,
    is_public BOOLEAN DEFAULT false,
    usage_count INTEGER DEFAULT 0,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 建立表單提交會話表（用於追蹤完成時間）
CREATE TABLE IF NOT EXISTS form_submission_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    form_id UUID NOT NULL REFERENCES dynamic_forms(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_start TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    session_end TIMESTAMP WITH TIME ZONE,
    is_completed BOOLEAN DEFAULT false,
    completion_percentage DECIMAL(5,2) DEFAULT 0.0,
    last_field_id UUID REFERENCES dynamic_form_fields(id),
    
    UNIQUE(form_id, user_id)
);

-- 建立表單分析表
CREATE TABLE IF NOT EXISTS form_analytics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    form_id UUID NOT NULL REFERENCES dynamic_forms(id) ON DELETE CASCADE,
    analytics_date DATE NOT NULL DEFAULT CURRENT_DATE,
    total_views INTEGER DEFAULT 0,
    total_starts INTEGER DEFAULT 0,
    total_completions INTEGER DEFAULT 0,
    average_completion_time DECIMAL(10,2), -- 秒
    bounce_rate DECIMAL(5,2), -- 百分比
    field_analytics JSONB DEFAULT '{}',
    
    UNIQUE(form_id, analytics_date)
);

-- 建立條件邏輯執行日誌表
CREATE TABLE IF NOT EXISTS conditional_logic_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    form_id UUID NOT NULL REFERENCES dynamic_forms(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    field_id UUID NOT NULL REFERENCES dynamic_form_fields(id) ON DELETE CASCADE,
    condition_met BOOLEAN NOT NULL,
    action_taken VARCHAR(50) NOT NULL,
    trigger_value JSONB,
    executed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 建立表單共享設定表
CREATE TABLE IF NOT EXISTS form_sharing_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    form_id UUID NOT NULL REFERENCES dynamic_forms(id) ON DELETE CASCADE,
    sharing_type VARCHAR(20) DEFAULT 'private' CHECK (sharing_type IN ('private', 'public', 'link', 'embedded')),
    access_token VARCHAR(255) UNIQUE,
    password_protected BOOLEAN DEFAULT false,
    access_password VARCHAR(255),
    expiry_date TIMESTAMP WITH TIME ZONE,
    max_submissions INTEGER,
    current_submissions INTEGER DEFAULT 0,
    allowed_domains TEXT[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(form_id)
);

-- 建立索引以提升查詢效能
CREATE INDEX IF NOT EXISTS idx_dynamic_forms_parent ON dynamic_forms(parent_form_id);
CREATE INDEX IF NOT EXISTS idx_dynamic_forms_published ON dynamic_forms(published_at);
CREATE INDEX IF NOT EXISTS idx_dynamic_forms_active_type ON dynamic_forms(is_active, form_type);

CREATE INDEX IF NOT EXISTS idx_form_fields_conditional ON dynamic_form_fields USING GIN(conditional_logic);
CREATE INDEX IF NOT EXISTS idx_form_fields_dependencies ON dynamic_form_fields USING GIN(dependencies);
CREATE INDEX IF NOT EXISTS idx_form_fields_width ON dynamic_form_fields(width);

CREATE INDEX IF NOT EXISTS idx_form_templates_category ON form_templates(category);
CREATE INDEX IF NOT EXISTS idx_form_templates_public ON form_templates(is_public);
CREATE INDEX IF NOT EXISTS idx_form_templates_usage ON form_templates(usage_count DESC);

CREATE INDEX IF NOT EXISTS idx_submission_sessions_form_user ON form_submission_sessions(form_id, user_id);
CREATE INDEX IF NOT EXISTS idx_submission_sessions_completed ON form_submission_sessions(is_completed);
CREATE INDEX IF NOT EXISTS idx_submission_sessions_start ON form_submission_sessions(session_start);

CREATE INDEX IF NOT EXISTS idx_form_analytics_form_date ON form_analytics(form_id, analytics_date);
CREATE INDEX IF NOT EXISTS idx_form_analytics_date ON form_analytics(analytics_date);

CREATE INDEX IF NOT EXISTS idx_conditional_logs_form ON conditional_logic_logs(form_id);
CREATE INDEX IF NOT EXISTS idx_conditional_logs_user ON conditional_logic_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_conditional_logs_executed ON conditional_logic_logs(executed_at);

CREATE INDEX IF NOT EXISTS idx_form_sharing_token ON form_sharing_settings(access_token);
CREATE INDEX IF NOT EXISTS idx_form_sharing_type ON form_sharing_settings(sharing_type);

-- 建立觸發器函數來更新表單版本號
CREATE OR REPLACE FUNCTION update_form_version()
RETURNS TRIGGER AS $$
BEGIN
    -- 如果是新表單且有父表單，自動設定版本號
    IF TG_OP = 'INSERT' AND NEW.parent_form_id IS NOT NULL THEN
        SELECT COALESCE(MAX(version), 0) + 1 
        INTO NEW.version
        FROM dynamic_forms 
        WHERE id = NEW.parent_form_id OR parent_form_id = NEW.parent_form_id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 建立版本控制觸發器
DROP TRIGGER IF EXISTS form_version_trigger ON dynamic_forms;
CREATE TRIGGER form_version_trigger
    BEFORE INSERT ON dynamic_forms
    FOR EACH ROW
    EXECUTE FUNCTION update_form_version();

-- 建立函數來更新提交會話
CREATE OR REPLACE FUNCTION update_submission_session()
RETURNS TRIGGER AS $$
BEGIN
    -- 更新或創建提交會話
    INSERT INTO form_submission_sessions (form_id, user_id, last_field_id)
    VALUES (NEW.form_id, NEW.user_id, NEW.field_id)
    ON CONFLICT (form_id, user_id)
    DO UPDATE SET 
        last_field_id = NEW.field_id,
        session_end = NOW(),
        completion_percentage = (
            SELECT (COUNT(*)::float / 
                   (SELECT COUNT(*) FROM dynamic_form_fields WHERE form_id = NEW.form_id AND is_active = true)
                   ) * 100
            FROM dynamic_form_responses dfr
            JOIN dynamic_form_fields dff ON dfr.field_id = dff.id
            WHERE dfr.form_id = NEW.form_id 
            AND dfr.user_id = NEW.user_id 
            AND dff.is_active = true
        );
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 建立提交會話觸發器
DROP TRIGGER IF EXISTS submission_session_trigger ON dynamic_form_responses;
CREATE TRIGGER submission_session_trigger
    AFTER INSERT OR UPDATE ON dynamic_form_responses
    FOR EACH ROW
    EXECUTE FUNCTION update_submission_session();

-- 建立函數來更新表單分析
CREATE OR REPLACE FUNCTION update_form_analytics()
RETURNS TRIGGER AS $$
BEGIN
    -- 更新當日分析數據
    INSERT INTO form_analytics (form_id, analytics_date, total_completions)
    VALUES (NEW.form_id, CURRENT_DATE, 1)
    ON CONFLICT (form_id, analytics_date)
    DO UPDATE SET 
        total_completions = form_analytics.total_completions + 1,
        average_completion_time = (
            SELECT AVG(EXTRACT(EPOCH FROM (session_end - session_start)))
            FROM form_submission_sessions
            WHERE form_id = NEW.form_id 
            AND is_completed = true
            AND session_end::date = CURRENT_DATE
        );
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 建立分析觸發器（當會話標記為完成時）
DROP TRIGGER IF EXISTS analytics_trigger ON form_submission_sessions;
CREATE TRIGGER analytics_trigger
    AFTER UPDATE OF is_completed ON form_submission_sessions
    FOR EACH ROW
    WHEN (NEW.is_completed = true AND OLD.is_completed = false)
    EXECUTE FUNCTION update_form_analytics();

-- 插入一些預設表單模板
INSERT INTO form_templates (template_name, template_description, category, template_data, is_public) VALUES
(
    '基本個人資料表單',
    '包含姓名、電話、電子郵件等基本個人資料欄位的表單模板',
    'personal',
    '{
        "fields": [
            {
                "fieldName": "full_name",
                "fieldType": "text",
                "fieldLabel": {"zh": "姓名", "en": "Full Name"},
                "isRequired": true,
                "displayOrder": 1,
                "width": "full"
            },
            {
                "fieldName": "email",
                "fieldType": "email",
                "fieldLabel": {"zh": "電子郵件", "en": "Email"},
                "isRequired": true,
                "displayOrder": 2,
                "width": "half"
            },
            {
                "fieldName": "phone",
                "fieldType": "phone",
                "fieldLabel": {"zh": "電話號碼", "en": "Phone Number"},
                "isRequired": true,
                "displayOrder": 3,
                "width": "half"
            }
        ],
        "layout": {
            "theme": "modern",
            "columns": 2,
            "spacing": "normal",
            "showProgressBar": false
        }
    }',
    true
),
(
    '工作經驗調查表',
    '用於收集工作經驗和技能資訊的表單模板',
    'employment',
    '{
        "fields": [
            {
                "fieldName": "years_experience",
                "fieldType": "number",
                "fieldLabel": {"zh": "工作年資", "en": "Years of Experience"},
                "isRequired": true,
                "displayOrder": 1,
                "width": "half"
            },
            {
                "fieldName": "skills",
                "fieldType": "multiselect",
                "fieldLabel": {"zh": "專業技能", "en": "Professional Skills"},
                "fieldOptions": {
                    "options": [
                        {"value": "cooking", "label": {"zh": "烹飪", "en": "Cooking"}},
                        {"value": "cleaning", "label": {"zh": "清潔", "en": "Cleaning"}},
                        {"value": "childcare", "label": {"zh": "照顧兒童", "en": "Childcare"}},
                        {"value": "eldercare", "label": {"zh": "照顧長者", "en": "Elder Care"}}
                    ]
                },
                "isRequired": true,
                "displayOrder": 2,
                "width": "full"
            },
            {
                "fieldName": "availability",
                "fieldType": "radio",
                "fieldLabel": {"zh": "工作時間", "en": "Availability"},
                "fieldOptions": {
                    "options": [
                        {"value": "full_time", "label": {"zh": "全職", "en": "Full Time"}},
                        {"value": "part_time", "label": {"zh": "兼職", "en": "Part Time"}},
                        {"value": "live_in", "label": {"zh": "住家", "en": "Live-in"}}
                    ]
                },
                "isRequired": true,
                "displayOrder": 3,
                "width": "full"
            }
        ],
        "layout": {
            "theme": "default",
            "columns": 1,
            "spacing": "normal",
            "showProgressBar": true
        }
    }',
    true
)
ON CONFLICT DO NOTHING;

-- 建立視圖來簡化常用查詢
CREATE OR REPLACE VIEW form_statistics AS
SELECT 
    df.id,
    df.form_name,
    df.form_type,
    df.is_active,
    COUNT(DISTINCT dfr.user_id) as total_responses,
    COUNT(dff.id) as total_fields,
    AVG(fss.completion_percentage) as avg_completion_rate,
    AVG(EXTRACT(EPOCH FROM (fss.session_end - fss.session_start))) as avg_completion_time
FROM dynamic_forms df
LEFT JOIN dynamic_form_fields dff ON df.id = dff.form_id AND dff.is_active = true
LEFT JOIN dynamic_form_responses dfr ON dff.id = dfr.field_id
LEFT JOIN form_submission_sessions fss ON df.id = fss.form_id AND fss.is_completed = true
GROUP BY df.id, df.form_name, df.form_type, df.is_active;

-- 建立活躍表單視圖
CREATE OR REPLACE VIEW active_forms_with_fields AS
SELECT 
    df.*,
    json_agg(
        json_build_object(
            'id', dff.id,
            'fieldName', dff.field_name,
            'fieldType', dff.field_type,
            'fieldLabel', dff.field_label,
            'fieldOptions', dff.field_options,
            'validationRules', dff.validation_rules,
            'conditionalLogic', dff.conditional_logic,
            'dependencies', dff.dependencies,
            'isRequired', dff.is_required,
            'displayOrder', dff.display_order,
            'width', dff.width,
            'placeholder', dff.placeholder,
            'helpText', dff.help_text
        )
        ORDER BY dff.display_order ASC
    ) FILTER (WHERE dff.id IS NOT NULL) as fields
FROM dynamic_forms df
LEFT JOIN dynamic_form_fields dff ON df.id = dff.form_id AND dff.is_active = true
WHERE df.is_active = true
GROUP BY df.id;

COMMENT ON TABLE form_templates IS '表單模板表 - 儲存可重複使用的表單模板';
COMMENT ON TABLE form_submission_sessions IS '表單提交會話表 - 追蹤用戶填寫表單的過程';
COMMENT ON TABLE form_analytics IS '表單分析表 - 儲存表單使用統計資料';
COMMENT ON TABLE conditional_logic_logs IS '條件邏輯執行日誌表 - 記錄條件邏輯的執行情況';
COMMENT ON TABLE form_sharing_settings IS '表單共享設定表 - 管理表單的共享和存取權限';
COMMENT ON VIEW form_statistics IS '表單統計視圖 - 提供表單使用情況的統計資訊';
COMMENT ON VIEW active_forms_with_fields IS '活躍表單視圖 - 顯示所有活躍表單及其欄位';