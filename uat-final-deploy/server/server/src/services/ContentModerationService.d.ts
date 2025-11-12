/**
 * 內容審核服務
 * 提供訊息內容過濾、敏感詞檢測、聯繫方式阻擋等功能
 */
export declare class ContentModerationService {
    private static readonly PHONE_PATTERNS;
    private static readonly EMAIL_PATTERN;
    private static readonly FACEBOOK_PATTERNS;
    private static readonly PROFANITY_WORDS;
    /**
     * 檢測訊息內容是否包含聯繫方式
     */
    static detectContactInfo(content: string): {
        hasContactInfo: boolean;
        detectedTypes: string[];
        blockedContent: string;
    };
    /**
     * 檢測訊息內容是否包含粗言穢語
     */
    static detectProfanity(content: string, languages?: string[]): {
        hasProfanity: boolean;
        detectedWords: string[];
        detectedLanguages: string[];
    };
    /**
     * 檢測訊息內容是否包含自訂敏感詞
     */
    static detectSensitiveWords(content: string): Promise<{
        hasSensitiveWords: boolean;
        detectedWords: string[];
    }>;
    /**
     * 綜合檢查訊息內容
     */
    static moderateContent(content: string, languages?: string[]): Promise<{
        isAllowed: boolean;
        violations: string[];
        filteredContent: string;
        details: {
            contactInfo?: {
                hasContactInfo: boolean;
                detectedTypes: string[];
            };
            profanity?: {
                hasProfanity: boolean;
                detectedWords: string[];
            };
            sensitiveWords?: {
                hasSensitiveWords: boolean;
                detectedWords: string[];
            };
        };
    }>;
    /**
     * 舉報訊息
     */
    static reportMessage(messageId: string, reporterId: string, reason: string, description?: string): Promise<{
        id: string;
        messageId: string;
        reporterId: string;
        reason: string;
        status: string;
        createdAt: Date;
    }>;
    /**
     * 獲取舉報列表（管理員用）
     */
    static getReports(status?: 'pending' | 'reviewed' | 'resolved' | 'dismissed', limit?: number, offset?: number): Promise<Array<{
        id: string;
        messageId: string;
        reporterId: string;
        reason: string;
        description?: string;
        status: string;
        createdAt: Date;
        reviewedAt?: Date;
        reviewedBy?: string;
    }>>;
    /**
     * 處理舉報（管理員用）
     */
    static handleReport(reportId: string, reviewerId: string, action: 'resolved' | 'dismissed', notes?: string): Promise<void>;
    /**
     * 添加自訂敏感詞（管理員用）
     */
    static addSensitiveWord(word: string, adminId: string): Promise<void>;
    /**
     * 移除自訂敏感詞（管理員用）
     */
    static removeSensitiveWord(word: string): Promise<void>;
    /**
     * 獲取所有敏感詞列表（管理員用）
     */
    static getSensitiveWords(activeOnly?: boolean): Promise<string[]>;
}
export declare const contentModerationService: ContentModerationService;
//# sourceMappingURL=ContentModerationService.d.ts.map