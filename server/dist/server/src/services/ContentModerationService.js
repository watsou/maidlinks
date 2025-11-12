"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.contentModerationService = exports.ContentModerationService = void 0;
const database_1 = require("../config/database");
const validation_1 = require("../utils/validation");
/**
 * 內容審核服務
 * 提供訊息內容過濾、敏感詞檢測、聯繫方式阻擋等功能
 */
class ContentModerationService {
    /**
     * 檢測訊息內容是否包含聯繫方式
     */
    static detectContactInfo(content) {
        const detectedTypes = [];
        let blockedContent = content;
        // 檢測電話號碼
        let hasPhone = false;
        for (const pattern of this.PHONE_PATTERNS) {
            if (pattern.test(content)) {
                hasPhone = true;
                blockedContent = blockedContent.replace(pattern, '[已阻擋的電話號碼]');
            }
        }
        if (hasPhone) {
            detectedTypes.push('phone');
        }
        // 檢測電子郵件
        if (this.EMAIL_PATTERN.test(content)) {
            detectedTypes.push('email');
            blockedContent = blockedContent.replace(this.EMAIL_PATTERN, '[已阻擋的電子郵件]');
        }
        // 檢測 Facebook 帳號
        let hasFacebook = false;
        for (const pattern of this.FACEBOOK_PATTERNS) {
            if (pattern.test(content)) {
                hasFacebook = true;
                blockedContent = blockedContent.replace(pattern, '[已阻擋的社交媒體帳號]');
            }
        }
        if (hasFacebook) {
            detectedTypes.push('facebook');
        }
        return {
            hasContactInfo: detectedTypes.length > 0,
            detectedTypes,
            blockedContent,
        };
    }
    /**
     * 檢測訊息內容是否包含粗言穢語
     */
    static detectProfanity(content, languages = ['zh-TW', 'en']) {
        const detectedWords = [];
        const detectedLanguages = [];
        const contentLower = content.toLowerCase();
        // 檢查所有支援的語言
        const languagesToCheck = languages.length > 0 ? languages : Object.keys(this.PROFANITY_WORDS);
        for (const lang of languagesToCheck) {
            const words = this.PROFANITY_WORDS[lang] || [];
            for (const word of words) {
                const wordLower = word.toLowerCase();
                if (contentLower.includes(wordLower)) {
                    if (!detectedWords.includes(word)) {
                        detectedWords.push(word);
                    }
                    if (!detectedLanguages.includes(lang)) {
                        detectedLanguages.push(lang);
                    }
                }
            }
        }
        return {
            hasProfanity: detectedWords.length > 0,
            detectedWords,
            detectedLanguages,
        };
    }
    /**
     * 檢測訊息內容是否包含自訂敏感詞
     */
    static async detectSensitiveWords(content) {
        try {
            // 從資料庫獲取敏感詞列表
            const query = `
        SELECT word_text, is_active
        FROM moderation_rules
        WHERE rule_type = 'sensitive_word' AND is_active = true
      `;
            const result = await database_1.db.query(query);
            const sensitiveWords = result.rows.map(row => row.word_text.toLowerCase());
            const detectedWords = [];
            const contentLower = content.toLowerCase();
            for (const word of sensitiveWords) {
                if (contentLower.includes(word)) {
                    detectedWords.push(word);
                }
            }
            return {
                hasSensitiveWords: detectedWords.length > 0,
                detectedWords,
            };
        }
        catch (error) {
            console.error('Detect sensitive words error:', error);
            // 如果資料庫查詢失敗，返回安全的預設值
            return {
                hasSensitiveWords: false,
                detectedWords: [],
            };
        }
    }
    /**
     * 綜合檢查訊息內容
     */
    static async moderateContent(content, languages = ['zh-TW', 'en']) {
        const violations = [];
        let filteredContent = content;
        const details = {};
        // 檢測聯繫方式
        const contactInfo = this.detectContactInfo(content);
        details.contactInfo = {
            hasContactInfo: contactInfo.hasContactInfo,
            detectedTypes: contactInfo.detectedTypes,
        };
        if (contactInfo.hasContactInfo) {
            violations.push('包含聯繫方式');
            filteredContent = contactInfo.blockedContent;
        }
        // 檢測粗言穢語
        const profanity = this.detectProfanity(content, languages);
        details.profanity = {
            hasProfanity: profanity.hasProfanity,
            detectedWords: profanity.detectedWords,
        };
        if (profanity.hasProfanity) {
            violations.push('包含不雅用語');
        }
        // 檢測敏感詞
        const sensitiveWords = await this.detectSensitiveWords(content);
        details.sensitiveWords = {
            hasSensitiveWords: sensitiveWords.hasSensitiveWords,
            detectedWords: sensitiveWords.detectedWords,
        };
        if (sensitiveWords.hasSensitiveWords) {
            violations.push('包含敏感詞');
        }
        return {
            isAllowed: violations.length === 0,
            violations,
            filteredContent,
            details,
        };
    }
    /**
     * 舉報訊息
     */
    static async reportMessage(messageId, reporterId, reason, description) {
        try {
            // 驗證輸入
            if (!messageId || !reporterId || !reason) {
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'report', message: '訊息 ID、舉報者和舉報原因不能為空' }
                ]);
            }
            // 檢查是否已經舉報過
            const checkQuery = `
        SELECT id FROM message_reports
        WHERE message_id = $1 AND reporter_id = $2
      `;
            const checkResult = await database_1.db.query(checkQuery, [messageId, reporterId]);
            if (checkResult.rows.length > 0) {
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'report', message: '您已經舉報過此訊息' }
                ]);
            }
            // 創建舉報記錄
            const insertQuery = `
        INSERT INTO message_reports (message_id, reporter_id, reason, description, status)
        VALUES ($1, $2, $3, $4, 'pending')
        RETURNING id, message_id, reporter_id, reason, status, created_at
      `;
            const result = await database_1.db.query(insertQuery, [
                messageId,
                reporterId,
                reason,
                description || null,
            ]);
            const row = result.rows[0];
            return {
                id: row.id,
                messageId: row.message_id,
                reporterId: row.reporter_id,
                reason: row.reason,
                status: row.status,
                createdAt: new Date(row.created_at),
            };
        }
        catch (error) {
            console.error('Report message error:', error);
            throw error;
        }
    }
    /**
     * 獲取舉報列表（管理員用）
     */
    static async getReports(status, limit = 50, offset = 0) {
        try {
            let query = `
        SELECT 
          id, message_id, reporter_id, reason, description, 
          status, created_at, reviewed_at, reviewed_by
        FROM message_reports
      `;
            const params = [];
            if (status) {
                query += ` WHERE status = $1`;
                params.push(status);
            }
            query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
            params.push(limit, offset);
            const result = await database_1.db.query(query, params);
            return result.rows.map(row => ({
                id: row.id,
                messageId: row.message_id,
                reporterId: row.reporter_id,
                reason: row.reason,
                description: row.description,
                status: row.status,
                createdAt: new Date(row.created_at),
                reviewedAt: row.reviewed_at ? new Date(row.reviewed_at) : undefined,
                reviewedBy: row.reviewed_by,
            }));
        }
        catch (error) {
            console.error('Get reports error:', error);
            throw error;
        }
    }
    /**
     * 處理舉報（管理員用）
     */
    static async handleReport(reportId, reviewerId, action, notes) {
        try {
            // 驗證輸入
            if (!reportId || !reviewerId || !action) {
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'report', message: '舉報 ID、審核者和處理動作不能為空' }
                ]);
            }
            const query = `
        UPDATE message_reports
        SET 
          status = $2,
          reviewed_by = $3,
          reviewed_at = NOW(),
          admin_notes = $4
        WHERE id = $1 AND status = 'pending'
      `;
            const result = await database_1.db.query(query, [
                reportId,
                action,
                reviewerId,
                notes || null,
            ]);
            if (result.rowCount === 0) {
                throw new validation_1.ValidationError('操作失敗', [
                    { field: 'reportId', message: '舉報不存在或已經處理' }
                ]);
            }
        }
        catch (error) {
            console.error('Handle report error:', error);
            throw error;
        }
    }
    /**
     * 添加自訂敏感詞（管理員用）
     */
    static async addSensitiveWord(word, adminId) {
        try {
            if (!word || !adminId) {
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'word', message: '敏感詞和管理員 ID 不能為空' }
                ]);
            }
            const query = `
        INSERT INTO moderation_rules (rule_type, word_text, is_active, created_by)
        VALUES ('sensitive_word', $1, true, $2)
        ON CONFLICT (rule_type, word_text) DO NOTHING
      `;
            await database_1.db.query(query, [word.toLowerCase(), adminId]);
        }
        catch (error) {
            console.error('Add sensitive word error:', error);
            throw error;
        }
    }
    /**
     * 移除自訂敏感詞（管理員用）
     */
    static async removeSensitiveWord(word) {
        try {
            if (!word) {
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'word', message: '敏感詞不能為空' }
                ]);
            }
            const query = `
        UPDATE moderation_rules
        SET is_active = false
        WHERE rule_type = 'sensitive_word' AND word_text = $1
      `;
            await database_1.db.query(query, [word.toLowerCase()]);
        }
        catch (error) {
            console.error('Remove sensitive word error:', error);
            throw error;
        }
    }
    /**
     * 獲取所有敏感詞列表（管理員用）
     */
    static async getSensitiveWords(activeOnly = true) {
        try {
            let query = `
        SELECT word_text
        FROM moderation_rules
        WHERE rule_type = 'sensitive_word'
      `;
            if (activeOnly) {
                query += ` AND is_active = true`;
            }
            query += ` ORDER BY word_text`;
            const result = await database_1.db.query(query);
            return result.rows.map(row => row.word_text);
        }
        catch (error) {
            console.error('Get sensitive words error:', error);
            return [];
        }
    }
}
exports.ContentModerationService = ContentModerationService;
// 電話號碼檢測正則表達式（支援多種格式）
ContentModerationService.PHONE_PATTERNS = [
    /\+?\d{1,4}[\s-]?\(?\d{1,4}\)?[\s-]?\d{1,4}[\s-]?\d{1,9}/g, // 國際格式
    /\d{8,}/g, // 連續8位以上數字
    /\d{4}[\s-]\d{4}/g, // 4-4格式
    /\d{3}[\s-]\d{3}[\s-]\d{4}/g, // 3-3-4格式
];
// 電子郵件檢測正則表達式
ContentModerationService.EMAIL_PATTERN = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi;
// Facebook 帳號檢測正則表達式
ContentModerationService.FACEBOOK_PATTERNS = [
    /(?:facebook\.com|fb\.com|fb\.me)\/[\w.-]+/gi,
    /@[\w.-]+/g, // @username 格式
    /(?:fb|facebook)[\s:：]+[\w.-]+/gi, // fb: username 或 facebook: username
];
// 多語言粗言穢語詞庫（基礎版本，實際應用中應從資料庫載入）
ContentModerationService.PROFANITY_WORDS = {
    // 繁體中文
    'zh-TW': ['幹', '操', '靠北', '靠腰', '三小', '媽的', '他媽的', '屌', '雞掰', '機掰'],
    // 英文
    'en': ['fuck', 'shit', 'bitch', 'asshole', 'damn', 'bastard', 'cunt', 'dick'],
    // 印尼文
    'id': ['anjing', 'babi', 'bangsat', 'kampret', 'tolol', 'goblok', 'kontol', 'memek'],
    // 菲律賓文（他加祿語）
    'tl': ['putang', 'gago', 'tangina', 'bobo', 'tanga', 'ulol', 'tarantado'],
    // 泰文
    'th': ['ไอ้เหี้ย', 'สัส', 'ควาย', 'เชี่ย', 'เย็ด', 'หี'],
    // 越南文
    'vi': ['đụ', 'địt', 'lồn', 'cặc', 'đéo', 'mẹ', 'chó', 'loz'],
    // 緬甸文
    'my': ['ကောင်', 'ခွေး', 'လီး'],
};
// 創建服務實例
exports.contentModerationService = new ContentModerationService();
//# sourceMappingURL=ContentModerationService.js.map