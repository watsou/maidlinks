/**
 * 內容審核系統簡單測試腳本（不需要資料庫連接）
 * 測試訊息內容過濾、聯繫方式阻擋、粗言穢語檢測等功能
 */
declare const PHONE_PATTERNS: RegExp[];
declare const EMAIL_PATTERN: RegExp;
declare const FACEBOOK_PATTERNS: RegExp[];
declare const PROFANITY_WORDS: {
    [key: string]: string[];
};
declare function detectContactInfo(content: string): {
    hasContactInfo: boolean;
    detectedTypes: string[];
    blockedContent: string;
};
declare function detectProfanity(content: string, languages?: string[]): {
    hasProfanity: boolean;
    detectedWords: string[];
    detectedLanguages: string[];
};
declare function testContentModeration(): void;
//# sourceMappingURL=test-content-moderation-simple.d.ts.map