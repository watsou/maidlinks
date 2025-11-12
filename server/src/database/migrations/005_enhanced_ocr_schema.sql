-- 增強 OCR 文件認證系統的資料庫 Schema

-- 添加新的文件類型和優先級欄位到現有的 documents 表
ALTER TABLE documents 
ADD COLUMN IF NOT EXISTS priority VARCHAR(10) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
ADD COLUMN IF NOT EXISTS admin_review_required BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS review_notes TEXT,
ADD COLUMN IF NOT EXISTS reviewer_id UUID REFERENCES users(id),
ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP WITH TIME ZONE;

-- 更新文件類型檢查約束以支援新的文件類型
ALTER TABLE documents 
DROP CONSTRAINT IF EXISTS documents_document_type_check;

ALTER TABLE documents 
ADD CONSTRAINT documents_document_type_check 
CHECK (document_type IN (
  'passport', 'id_card', 'work_permit', 'certificate', 
  'diploma', 'medical_certificate', 'police_clearance', 
  'employment_contract', 'reference_letter', 'training_certificate', 
  'language_certificate', 'driving_license'
));

-- 更新驗證狀態檢查約束以支援新的狀態
ALTER TABLE documents 
DROP CONSTRAINT IF EXISTS documents_verification_status_check;

ALTER TABLE documents 
ADD CONSTRAINT documents_verification_status_check 
CHECK (verification_status IN ('pending', 'verified', 'rejected', 'requires_review'));

-- 建立文件審核歷史表
CREATE TABLE IF NOT EXISTS document_review_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    reviewer_id UUID NOT NULL REFERENCES users(id),
    previous_status VARCHAR(20),
    new_status VARCHAR(20) NOT NULL,
    review_notes TEXT,
    confidence_override DECIMAL(5,2),
    reviewed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT review_history_status_check 
    CHECK (new_status IN ('pending', 'verified', 'rejected', 'requires_review'))
);

-- 建立文件處理統計表
CREATE TABLE IF NOT EXISTS document_processing_stats (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_type VARCHAR(50) NOT NULL,
    processing_date DATE NOT NULL DEFAULT CURRENT_DATE,
    total_processed INTEGER DEFAULT 0,
    auto_verified INTEGER DEFAULT 0,
    requires_review INTEGER DEFAULT 0,
    rejected INTEGER DEFAULT 0,
    average_confidence DECIMAL(5,2),
    average_processing_time DECIMAL(8,2), -- 秒
    
    UNIQUE(document_type, processing_date)
);

-- 建立審核員績效統計表
CREATE TABLE IF NOT EXISTS reviewer_performance_stats (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    reviewer_id UUID NOT NULL REFERENCES users(id),
    review_date DATE NOT NULL DEFAULT CURRENT_DATE,
    reviews_completed INTEGER DEFAULT 0,
    average_review_time DECIMAL(8,2), -- 分鐘
    accuracy_rate DECIMAL(5,2), -- 準確率
    
    UNIQUE(reviewer_id, review_date)
);

-- 建立索引以提升查詢效能
CREATE INDEX IF NOT EXISTS idx_documents_priority ON documents(priority);
CREATE INDEX IF NOT EXISTS idx_documents_admin_review ON documents(admin_review_required);
CREATE INDEX IF NOT EXISTS idx_documents_reviewer ON documents(reviewer_id);
CREATE INDEX IF NOT EXISTS idx_documents_reviewed_at ON documents(reviewed_at);

CREATE INDEX IF NOT EXISTS idx_review_history_document ON document_review_history(document_id);
CREATE INDEX IF NOT EXISTS idx_review_history_reviewer ON document_review_history(reviewer_id);
CREATE INDEX IF NOT EXISTS idx_review_history_date ON document_review_history(reviewed_at);

CREATE INDEX IF NOT EXISTS idx_processing_stats_type_date ON document_processing_stats(document_type, processing_date);
CREATE INDEX IF NOT EXISTS idx_reviewer_stats_date ON reviewer_performance_stats(reviewer_id, review_date);

-- 建立觸發器函數來記錄審核歷史
CREATE OR REPLACE FUNCTION record_document_review_history()
RETURNS TRIGGER AS $$
BEGIN
    -- 只有當驗證狀態改變時才記錄
    IF OLD.verification_status IS DISTINCT FROM NEW.verification_status THEN
        INSERT INTO document_review_history (
            document_id,
            reviewer_id,
            previous_status,
            new_status,
            review_notes,
            confidence_override
        ) VALUES (
            NEW.id,
            NEW.reviewer_id,
            OLD.verification_status,
            NEW.verification_status,
            NEW.review_notes,
            CASE 
                WHEN NEW.ocr_data IS NOT NULL AND OLD.ocr_data IS NOT NULL 
                THEN (NEW.ocr_data->>'confidence')::DECIMAL(5,2)
                ELSE NULL
            END
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 建立觸發器
DROP TRIGGER IF EXISTS document_review_history_trigger ON documents;
CREATE TRIGGER document_review_history_trigger
    AFTER UPDATE ON documents
    FOR EACH ROW
    EXECUTE FUNCTION record_document_review_history();

-- 建立函數來更新處理統計
CREATE OR REPLACE FUNCTION update_processing_stats()
RETURNS TRIGGER AS $$
BEGIN
    -- 更新當日統計
    INSERT INTO document_processing_stats (
        document_type,
        processing_date,
        total_processed,
        auto_verified,
        requires_review,
        rejected
    ) VALUES (
        NEW.document_type,
        CURRENT_DATE,
        1,
        CASE WHEN NEW.verification_status = 'verified' AND NOT NEW.admin_review_required THEN 1 ELSE 0 END,
        CASE WHEN NEW.verification_status = 'requires_review' THEN 1 ELSE 0 END,
        CASE WHEN NEW.verification_status = 'rejected' THEN 1 ELSE 0 END
    )
    ON CONFLICT (document_type, processing_date)
    DO UPDATE SET
        total_processed = document_processing_stats.total_processed + 1,
        auto_verified = document_processing_stats.auto_verified + 
            CASE WHEN NEW.verification_status = 'verified' AND NOT NEW.admin_review_required THEN 1 ELSE 0 END,
        requires_review = document_processing_stats.requires_review + 
            CASE WHEN NEW.verification_status = 'requires_review' THEN 1 ELSE 0 END,
        rejected = document_processing_stats.rejected + 
            CASE WHEN NEW.verification_status = 'rejected' THEN 1 ELSE 0 END;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 建立統計觸發器
DROP TRIGGER IF EXISTS processing_stats_trigger ON documents;
CREATE TRIGGER processing_stats_trigger
    AFTER INSERT ON documents
    FOR EACH ROW
    EXECUTE FUNCTION update_processing_stats();

-- 插入一些初始統計資料（可選）
INSERT INTO document_processing_stats (
    document_type, processing_date, total_processed, auto_verified, requires_review, rejected
) VALUES 
    ('passport', CURRENT_DATE - INTERVAL '1 day', 15, 8, 5, 2),
    ('work_permit', CURRENT_DATE - INTERVAL '1 day', 12, 6, 4, 2),
    ('medical_certificate', CURRENT_DATE - INTERVAL '1 day', 8, 5, 2, 1),
    ('police_clearance', CURRENT_DATE - INTERVAL '1 day', 6, 3, 2, 1),
    ('diploma', CURRENT_DATE - INTERVAL '1 day', 4, 3, 1, 0)
ON CONFLICT (document_type, processing_date) DO NOTHING;

-- 建立視圖來簡化常用查詢
CREATE OR REPLACE VIEW pending_reviews AS
SELECT 
    d.*,
    u.phone_number as user_phone,
    CASE d.user_type 
        WHEN 'helper' THEN hp.name
        WHEN 'employer' THEN ep.contact_person
    END as user_name
FROM documents d
JOIN users u ON d.user_id = u.id
LEFT JOIN helper_profiles hp ON d.user_id = hp.user_id
LEFT JOIN employer_profiles ep ON d.user_id = ep.user_id
WHERE d.admin_review_required = true 
AND d.verification_status IN ('pending', 'requires_review')
ORDER BY 
    CASE d.priority 
        WHEN 'urgent' THEN 1 
        WHEN 'high' THEN 2 
        WHEN 'medium' THEN 3 
        WHEN 'low' THEN 4 
    END,
    d.uploaded_at ASC;

-- 建立審核統計視圖
CREATE OR REPLACE VIEW review_statistics AS
SELECT 
    COUNT(*) as total_pending,
    COUNT(*) FILTER (WHERE priority = 'urgent') as urgent_count,
    COUNT(*) FILTER (WHERE priority = 'high') as high_count,
    COUNT(*) FILTER (WHERE priority = 'medium') as medium_count,
    COUNT(*) FILTER (WHERE priority = 'low') as low_count,
    AVG(CASE WHEN ocr_data IS NOT NULL THEN (ocr_data->>'confidence')::DECIMAL(5,2) END) as avg_confidence
FROM documents 
WHERE admin_review_required = true 
AND verification_status IN ('pending', 'requires_review');

COMMENT ON TABLE documents IS '文件表 - 儲存用戶上傳的各類文件及其 OCR 處理結果';
COMMENT ON TABLE document_review_history IS '文件審核歷史表 - 記錄所有審核狀態變更';
COMMENT ON TABLE document_processing_stats IS '文件處理統計表 - 按日期和類型統計處理情況';
COMMENT ON TABLE reviewer_performance_stats IS '審核員績效統計表 - 記錄審核員的工作表現';
COMMENT ON VIEW pending_reviews IS '待審核文件視圖 - 顯示所有需要人工審核的文件';
COMMENT ON VIEW review_statistics IS '審核統計視圖 - 提供審核佇列的統計資訊';