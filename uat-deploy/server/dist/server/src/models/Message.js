"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessageModel = void 0;
const database_1 = require("../config/database");
const validation_1 = require("../utils/validation");
class MessageModel {
    // 發送訊息
    static async create(messageData) {
        // 驗證輸入資料
        if (!messageData.fromUserId || !messageData.toUserId || !messageData.content) {
            throw new validation_1.ValidationError('驗證失敗', [
                { field: 'message', message: '發送者、接收者和訊息內容不能為空' }
            ]);
        }
        if (messageData.fromUserId === messageData.toUserId) {
            throw new validation_1.ValidationError('驗證失敗', [
                { field: 'message', message: '不能發送訊息給自己' }
            ]);
        }
        const query = `
      INSERT INTO messages (
        from_user_id, to_user_id, content, message_type,
        is_content_masked, masked_content, contains_numbers
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id, from_user_id, to_user_id, content, message_type, 
                sent_at, read_at, conversation_id,
                is_content_masked, masked_content, contains_numbers
    `;
        const values = [
            messageData.fromUserId,
            messageData.toUserId,
            messageData.content,
            messageData.messageType || 'text',
            messageData.isContentMasked || false,
            messageData.maskedContent || null,
            messageData.containsNumbers || false
        ];
        try {
            const result = await database_1.db.query(query, values);
            const row = result.rows[0];
            return this.mapRowToMessage(row);
        }
        catch (error) {
            if (error.code === '23503') { // 外鍵約束違反
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'userId', message: '用戶不存在' }
                ]);
            }
            throw error;
        }
    }
    // 獲取對話訊息（根據查看者決定是否顯示屏蔽內容）
    static async getConversation(userId1, userId2, limit = 50, offset = 0) {
        if (!userId1 || !userId2) {
            throw new validation_1.ValidationError('驗證失敗', [
                { field: 'userId', message: '用戶 ID 不能為空' }
            ]);
        }
        const query = `
      SELECT 
        m.id, m.from_user_id, m.to_user_id, m.message_type, m.sent_at, m.read_at,
        m.conversation_id, m.is_content_masked, m.masked_content, m.contains_numbers,
        CASE 
          WHEN m.is_content_masked = true AND m.to_user_id = $1 THEN m.masked_content
          ELSE m.content
        END as content
      FROM messages m
      WHERE (m.from_user_id = $1 AND m.to_user_id = $2) 
         OR (m.from_user_id = $2 AND m.to_user_id = $1)
      ORDER BY m.sent_at DESC
      LIMIT $3 OFFSET $4
    `;
        const result = await database_1.db.query(query, [userId1, userId2, limit, offset]);
        return result.rows.map(row => this.mapRowToMessage(row));
    }
    // 獲取用戶的所有對話列表
    static async getConversations(userId) {
        if (!userId) {
            throw new validation_1.ValidationError('驗證失敗', [
                { field: 'userId', message: '用戶 ID 不能為空' }
            ]);
        }
        const query = `
      WITH conversation_partners AS (
        SELECT DISTINCT 
          CASE 
            WHEN from_user_id = $1 THEN to_user_id 
            ELSE from_user_id 
          END as other_user_id
        FROM messages 
        WHERE from_user_id = $1 OR to_user_id = $1
      ),
      last_messages AS (
        SELECT DISTINCT ON (
          CASE 
            WHEN from_user_id = $1 THEN to_user_id 
            ELSE from_user_id 
          END
        )
          CASE 
            WHEN from_user_id = $1 THEN to_user_id 
            ELSE from_user_id 
          END as other_user_id,
          id, from_user_id, to_user_id, content, message_type, sent_at, read_at
        FROM messages 
        WHERE from_user_id = $1 OR to_user_id = $1
        ORDER BY 
          CASE 
            WHEN from_user_id = $1 THEN to_user_id 
            ELSE from_user_id 
          END,
          sent_at DESC
      ),
      unread_counts AS (
        SELECT 
          from_user_id as other_user_id,
          COUNT(*) as unread_count
        FROM messages 
        WHERE to_user_id = $1 AND read_at IS NULL
        GROUP BY from_user_id
      )
      SELECT 
        lm.other_user_id,
        lm.id, lm.from_user_id, lm.to_user_id, lm.content, 
        lm.message_type, lm.sent_at, lm.read_at,
        COALESCE(uc.unread_count, 0) as unread_count
      FROM last_messages lm
      LEFT JOIN unread_counts uc ON lm.other_user_id = uc.other_user_id
      ORDER BY lm.sent_at DESC
    `;
        const result = await database_1.db.query(query, [userId]);
        return result.rows.map(row => ({
            otherUserId: row.other_user_id,
            lastMessage: this.mapRowToMessage(row),
            unreadCount: parseInt(row.unread_count)
        }));
    }
    // 標記訊息為已讀
    static async markAsRead(messageId) {
        if (!messageId) {
            throw new validation_1.ValidationError('驗證失敗', [
                { field: 'messageId', message: '訊息 ID 不能為空' }
            ]);
        }
        const query = `
      UPDATE messages
      SET read_at = NOW()
      WHERE id = $1 AND read_at IS NULL
    `;
        const result = await database_1.db.query(query, [messageId]);
        return result.rowCount > 0;
    }
    // 標記對話中的所有未讀訊息為已讀
    static async markConversationAsRead(userId, otherUserId) {
        if (!userId || !otherUserId) {
            throw new validation_1.ValidationError('驗證失敗', [
                { field: 'userId', message: '用戶 ID 不能為空' }
            ]);
        }
        const query = `
      UPDATE messages
      SET read_at = NOW()
      WHERE from_user_id = $2 AND to_user_id = $1 AND read_at IS NULL
    `;
        const result = await database_1.db.query(query, [userId, otherUserId]);
        return result.rowCount;
    }
    // 獲取用戶的回覆率統計
    static async getReplyRate(userId) {
        if (!userId) {
            throw new validation_1.ValidationError('驗證失敗', [
                { field: 'userId', message: '用戶 ID 不能為空' }
            ]);
        }
        const query = `
      WITH received_messages AS (
        SELECT 
          m1.id,
          m1.from_user_id,
          m1.sent_at,
          MIN(m2.sent_at) as first_reply_at
        FROM messages m1
        LEFT JOIN messages m2 ON (
          m2.from_user_id = m1.to_user_id 
          AND m2.to_user_id = m1.from_user_id 
          AND m2.sent_at > m1.sent_at
        )
        WHERE m1.to_user_id = $1
          AND m1.sent_at >= NOW() - INTERVAL '30 days'
        GROUP BY m1.id, m1.from_user_id, m1.sent_at
      )
      SELECT 
        COUNT(*) as total_received,
        COUNT(first_reply_at) as total_replied,
        CASE 
          WHEN COUNT(*) > 0 THEN 
            ROUND((COUNT(first_reply_at)::decimal / COUNT(*)) * 100, 2)
          ELSE 0 
        END as reply_rate,
        CASE 
          WHEN COUNT(first_reply_at) > 0 THEN
            ROUND(AVG(EXTRACT(EPOCH FROM (first_reply_at - sent_at)) / 60), 2)
          ELSE 0
        END as avg_reply_time_minutes
      FROM received_messages
    `;
        const result = await database_1.db.query(query, [userId]);
        const row = result.rows[0];
        return {
            replyRate: parseFloat(row.reply_rate) || 0,
            totalReceived: parseInt(row.total_received) || 0,
            totalReplied: parseInt(row.total_replied) || 0,
            averageReplyTime: parseFloat(row.avg_reply_time_minutes) || 0
        };
    }
    // 更新用戶檔案中的回覆率
    static async updateUserReplyRate(userId) {
        const stats = await this.getReplyRate(userId);
        // 更新 helper_profiles 表中的 reply_rate
        const updateQuery = `
      UPDATE helper_profiles
      SET reply_rate = $2, updated_at = NOW()
      WHERE user_id = $1
    `;
        await database_1.db.query(updateQuery, [userId, stats.replyRate]);
        return stats.replyRate;
    }
    // 獲取訊息統計
    static async getMessageStats(userId) {
        if (!userId) {
            throw new validation_1.ValidationError('驗證失敗', [
                { field: 'userId', message: '用戶 ID 不能為空' }
            ]);
        }
        const query = `
      SELECT 
        COUNT(CASE WHEN from_user_id = $1 THEN 1 END) as total_sent,
        COUNT(CASE WHEN to_user_id = $1 THEN 1 END) as total_received,
        COUNT(CASE WHEN to_user_id = $1 AND read_at IS NULL THEN 1 END) as total_unread,
        COUNT(DISTINCT 
          CASE 
            WHEN from_user_id = $1 THEN to_user_id 
            WHEN to_user_id = $1 THEN from_user_id 
          END
        ) as conversation_count
      FROM messages
      WHERE from_user_id = $1 OR to_user_id = $1
    `;
        const result = await database_1.db.query(query, [userId]);
        const row = result.rows[0];
        return {
            totalSent: parseInt(row.total_sent) || 0,
            totalReceived: parseInt(row.total_received) || 0,
            totalUnread: parseInt(row.total_unread) || 0,
            conversationCount: parseInt(row.conversation_count) || 0
        };
    }
    // 根據 ID 查找訊息
    static async findById(id) {
        if (!id) {
            throw new validation_1.ValidationError('驗證失敗', [
                { field: 'id', message: '訊息 ID 不能為空' }
            ]);
        }
        const query = `
      SELECT id, from_user_id, to_user_id, content, message_type, sent_at, read_at
      FROM messages
      WHERE id = $1
    `;
        const result = await database_1.db.query(query, [id]);
        if (result.rows.length === 0) {
            return null;
        }
        return this.mapRowToMessage(result.rows[0]);
    }
    // 刪除訊息
    static async delete(id) {
        if (!id) {
            throw new validation_1.ValidationError('驗證失敗', [
                { field: 'id', message: '訊息 ID 不能為空' }
            ]);
        }
        const query = `DELETE FROM messages WHERE id = $1`;
        const result = await database_1.db.query(query, [id]);
        return result.rowCount > 0;
    }
    // 檢查用戶是否有權限查看訊息
    static async canUserAccessMessage(userId, messageId) {
        if (!userId || !messageId) {
            return false;
        }
        const query = `
      SELECT 1 FROM messages 
      WHERE id = $1 AND (from_user_id = $2 OR to_user_id = $2)
      LIMIT 1
    `;
        const result = await database_1.db.query(query, [messageId, userId]);
        return result.rows.length > 0;
    }
    // 將資料庫行映射到訊息物件
    static mapRowToMessage(row) {
        return {
            id: row.id,
            fromUserId: row.from_user_id,
            toUserId: row.to_user_id,
            content: row.content,
            messageType: row.message_type,
            sentAt: new Date(row.sent_at),
            readAt: row.read_at ? new Date(row.read_at) : undefined,
            conversationId: row.conversation_id,
            isContentMasked: row.is_content_masked || false,
            maskedContent: row.masked_content,
            containsNumbers: row.contains_numbers || false
        };
    }
}
exports.MessageModel = MessageModel;
//# sourceMappingURL=Message.js.map