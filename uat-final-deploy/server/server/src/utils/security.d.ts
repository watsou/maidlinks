/**
 * 安全性工具類
 */
export declare class SecurityUtils {
    private static tokenBlacklist;
    private static readonly ENCRYPTION_ALGORITHM;
    private static readonly HASH_ROUNDS;
    private static readonly SENSITIVE_DATA_FIELDS;
    /**
     * 生成安全的隨機字串
     */
    static generateSecureToken(length?: number): string;
    /**
     * 生成 CSRF token
     */
    static generateCSRFToken(): string;
    /**
     * 驗證 CSRF token
     */
    static validateCSRFToken(token: string, expectedToken: string): boolean;
    /**
     * 雜湊密碼（如果需要密碼功能）
     */
    static hashPassword(password: string): Promise<string>;
    /**
     * 驗證密碼
     */
    static verifyPassword(password: string, hash: string): Promise<boolean>;
    /**
     * 加密敏感數據
     */
    static encrypt(text: string, secretKey?: string): {
        encrypted: string;
        iv: string;
        tag: string;
    };
    /**
     * 解密敏感數據
     */
    static decrypt(encryptedData: {
        encrypted: string;
        iv: string;
        tag: string;
    }, secretKey?: string): string;
    /**
     * 加密個人敏感資料
     */
    static encryptPersonalData(data: any): any;
    /**
     * 解密個人敏感資料
     */
    static decryptPersonalData(data: any): any;
    /**
     * 檢查是否為敏感欄位
     */
    private static isSensitiveField;
    /**
     * 遮罩敏感資訊（用於日誌）
     */
    static maskSensitiveData(data: any): any;
    /**
     * 將 JWT token 加入黑名單
     */
    static blacklistToken(token: string): void;
    /**
     * 檢查 JWT token 是否被列入黑名單
     */
    static isTokenBlacklisted(token: string): boolean;
    /**
     * 清理過期的黑名單 token
     */
    static cleanupBlacklist(): void;
    /**
     * 獲取黑名單統計
     */
    static getBlacklistStats(): {
        totalBlacklisted: number;
        expiredTokens: number;
    };
    /**
     * 驗證 IP 地址格式
     */
    static isValidIP(ip: string): boolean;
    /**
     * 清理和驗證用戶輸入
     */
    static sanitizeInput(input: string): string;
    /**
     * 驗證電子郵件格式
     */
    static isValidEmail(email: string): boolean;
    /**
     * 生成設備指紋
     */
    static generateDeviceFingerprint(userAgent: string, ip: string): string;
    /**
     * 檢查密碼強度
     */
    static checkPasswordStrength(password: string): {
        score: number;
        feedback: string[];
        isStrong: boolean;
    };
    /**
     * 限制請求頻率的工具
     */
    static createRateLimiter(maxRequests: number, windowMs: number): (identifier: string) => {
        allowed: boolean;
        retryAfter?: number;
    };
}
export default SecurityUtils;
//# sourceMappingURL=security.d.ts.map