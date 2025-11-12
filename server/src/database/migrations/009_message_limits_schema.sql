-- 訂閱制訊息限制系統 Schema

-- 對話追蹤表（追蹤每個對話的訊息數量和訂閱狀態）
CREATE TABLE IF NOT EXISTS conversations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    helper_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    employer_message_count INTEGER DEFAULT 0,
    last_message_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- 確保每對用戶只有一個對話記錄
    UNIQUE(employer_id, helper_id),
    
    -- 確保僱主和外傭角色正確
    CONSTRAINT valid_conversation_users CHECK (employer_id != helper_id)
);

-- 為訊息表添加新欄位（如果不存在）
DO $$ 
BEGIN
    -- 添加內容屏蔽標記
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='messages' AND column_name='is_content_masked') THEN
        ALTER TABLE messages ADD COLUMN is_content_masked BOOLEAN DEFAULT FALSE;
    END IF;
    
    -- 添加屏蔽後的內容
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='messages' AND column_name='masked_content') THEN
        ALTER TABLE messages ADD COLUMN masked_content TEXT;
    END IF;
    
    -- 添加是否包含數字標記
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='messages' AND column_name='contains_numbers') THEN
        ALTER TABLE messages ADD COLUMN contains_numbers BOOLEAN DEFAULT FALSE;
    END IF;
    
    -- 添加對話 ID 外鍵
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='messages' AND column_name='conversation_id') THEN
        ALTER TABLE messages ADD COLUMN conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE;
    END IF;
END $$;

-- 建立索引
CREATE INDEX IF NOT EXISTS idx_conversations_employer ON conversations(employer_id);
CREATE INDEX IF NOT EXISTS idx_conversations_helper ON conversations(helper_id);
CREATE INDEX IF NOT EXISTS idx_conversations_last_message ON conversations(last_message_at);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_masked ON messages(is_content_masked);

-- 更新時間觸發器
CREATE TRIGGER update_conversations_updated_at BEFORE UPDATE ON conversations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 函數：獲取或創建對話記錄
CREATE OR REPLACE FUNCTION get_or_create_conversation(
    p_employer_id UUID,
    p_helper_id UUID
) RETURNS UUID AS $$
DECLARE
    v_conversation_id UUID;
BEGIN
    -- 嘗試獲取現有對話
    SELECT id INTO v_conversation_id
    FROM conversations
    WHERE employer_id = p_employer_id AND helper_id = p_helper_id;
    
    -- 如果不存在，創建新對話
    IF v_conversation_id IS NULL THEN
        INSERT INTO conversations (employer_id, helper_id)
        VALUES (p_employer_id, p_helper_id)
        RETURNING id INTO v_conversation_id;
    END IF;
    
    RETURN v_conversation_id;
END;
$$ LANGUAGE plpgsql;

-- 函數：更新對話訊息計數
CREATE OR REPLACE FUNCTION update_conversation_message_count()
RETURNS TRIGGER AS $$
DECLARE
    v_employer_id UUID;
    v_helper_id UUID;
    v_conversation_id UUID;
BEGIN
    -- 確定誰是僱主，誰是外傭
    SELECT 
        CASE WHEN u1.user_type = 'employer' THEN NEW.from_user_id ELSE NEW.to_user_id END,
        CASE WHEN u1.user_type = 'helper' THEN NEW.from_user_id ELSE NEW.to_user_id END
    INTO v_employer_id, v_helper_id
    FROM users u1
    WHERE u1.id = NEW.from_user_id OR u1.id = NEW.to_user_id
    LIMIT 1;
    
    -- 獲取或創建對話記錄
    v_conversation_id := get_or_create_conversation(v_employer_id, v_helper_id);
    
    -- 更新訊息的對話 ID
    NEW.conversation_id := v_conversation_id;
    
    -- 如果是僱主發送的訊息，增加計數
    IF NEW.from_user_id = v_employer_id THEN
        UPDATE conversations
        SET employer_message_count = employer_message_count + 1,
            last_message_at = NEW.sent_at,
            updated_at = NOW()
        WHERE id = v_conversation_id;
    ELSE
        -- 如果是外傭發送的訊息，只更新最後訊息時間
        UPDATE conversations
        SET last_message_at = NEW.sent_at,
            updated_at = NOW()
        WHERE id = v_conversation_id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 創建觸發器：在插入訊息時自動更新對話計數
DROP TRIGGER IF EXISTS trigger_update_conversation_count ON messages;
CREATE TRIGGER trigger_update_conversation_count
    BEFORE INSERT ON messages
    FOR EACH ROW
    EXECUTE FUNCTION update_conversation_message_count();

-- 函數：檢查僱主是否可以發送訊息
CREATE OR REPLACE FUNCTION can_employer_send_message(
    p_employer_id UUID,
    p_helper_id UUID
) RETURNS TABLE(
    can_send BOOLEAN,
    message_count INTEGER,
    has_subscription BOOLEAN,
    reason TEXT
) AS $$
DECLARE
    v_message_count INTEGER;
    v_has_subscription BOOLEAN;
    v_conversation_id UUID;
BEGIN
    -- 檢查是否有有效訂閱
    SELECT EXISTS(
        SELECT 1 FROM user_subscriptions
        WHERE user_id = p_employer_id
        AND status = 'active'
        AND end_date > NOW()
    ) INTO v_has_subscription;
    
    -- 如果有訂閱，可以無限發送
    IF v_has_subscription THEN
        RETURN QUERY SELECT TRUE, 0, TRUE, '有效訂閱'::TEXT;
        RETURN;
    END IF;
    
    -- 獲取對話記錄
    SELECT id, employer_message_count INTO v_conversation_id, v_message_count
    FROM conversations
    WHERE employer_id = p_employer_id AND helper_id = p_helper_id;
    
    -- 如果沒有對話記錄，可以發送
    IF v_conversation_id IS NULL THEN
        RETURN QUERY SELECT TRUE, 0, FALSE, '新對話'::TEXT;
        RETURN;
    END IF;
    
    -- 檢查是否超過 3 次限制
    IF v_message_count >= 3 THEN
        RETURN QUERY SELECT FALSE, v_message_count, FALSE, '已達到免費訊息限制（3次）'::TEXT;
        RETURN;
    END IF;
    
    -- 可以發送
    RETURN QUERY SELECT TRUE, v_message_count, FALSE, '免費訊息額度內'::TEXT;
END;
$$ LANGUAGE plpgsql;

-- 插入初始數據：為現有的訊息創建對話記錄
INSERT INTO conversations (employer_id, helper_id, employer_message_count, last_message_at, created_at)
SELECT 
    CASE WHEN u1.user_type = 'employer' THEN m.from_user_id ELSE m.to_user_id END as employer_id,
    CASE WHEN u1.user_type = 'helper' THEN m.from_user_id ELSE m.to_user_id END as helper_id,
    COUNT(CASE WHEN m.from_user_id = (
        CASE WHEN u1.user_type = 'employer' THEN m.from_user_id ELSE m.to_user_id END
    ) THEN 1 END) as employer_message_count,
    MAX(m.sent_at) as last_message_at,
    MIN(m.sent_at) as created_at
FROM messages m
JOIN users u1 ON u1.id = m.from_user_id OR u1.id = m.to_user_id
GROUP BY 
    CASE WHEN u1.user_type = 'employer' THEN m.from_user_id ELSE m.to_user_id END,
    CASE WHEN u1.user_type = 'helper' THEN m.from_user_id ELSE m.to_user_id END
ON CONFLICT (employer_id, helper_id) DO NOTHING;

-- 更新現有訊息的 conversation_id
UPDATE messages m
SET conversation_id = c.id
FROM conversations c
JOIN users u1 ON u1.id = m.from_user_id
JOIN users u2 ON u2.id = m.to_user_id
WHERE (
    (u1.user_type = 'employer' AND c.employer_id = m.from_user_id AND c.helper_id = m.to_user_id)
    OR (u2.user_type = 'employer' AND c.employer_id = m.to_user_id AND c.helper_id = m.from_user_id)
)
AND m.conversation_id IS NULL;
