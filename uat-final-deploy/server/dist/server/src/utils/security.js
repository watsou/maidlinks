"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SecurityUtils = void 0;
const crypto_1 = __importDefault(require("crypto"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const bcrypt_1 = __importDefault(require("bcrypt"));
/**
 * JWT Token 黑名單管理
 */
class TokenBlacklist {
    constructor() {
        this.blacklistedTokens = new Set();
        this.tokenExpiries = new Map();
    }
    /**
     * 將 token 加入黑名單
     */
    addToken(token) {
        try {
            const decoded = jsonwebtoken_1.default.decode(token);
            if (decoded && decoded.exp) {
                const tokenHash = this.hashToken(token);
                this.blacklistedTokens.add(tokenHash);
                this.tokenExpiries.set(tokenHash, decoded.exp * 1000); // 轉換為毫秒
            }
        }
        catch (error) {
            // 忽略無效的 token
        }
    }
    /**
     * 檢查 token 是否在黑名單中
     */
    isBlacklisted(token) {
        const tokenHash = this.hashToken(token);
        return this.blacklistedTokens.has(tokenHash);
    }
    /**
     * 清理過期的黑名單 token
     */
    cleanup() {
        const now = Date.now();
        const expiredTokens = [];
        for (const [tokenHash, expiry] of this.tokenExpiries) {
            if (now > expiry) {
                expiredTokens.push(tokenHash);
            }
        }
        for (const tokenHash of expiredTokens) {
            this.blacklistedTokens.delete(tokenHash);
            this.tokenExpiries.delete(tokenHash);
        }
    }
    /**
     * 生成 token 的雜湊值
     */
    hashToken(token) {
        return crypto_1.default.createHash('sha256').update(token).digest('hex');
    }
    /**
     * 獲取黑名單統計
     */
    getStats() {
        const now = Date.now();
        let expiredCount = 0;
        for (const expiry of this.tokenExpiries.values()) {
            if (now > expiry) {
                expiredCount++;
            }
        }
        return {
            totalBlacklisted: this.blacklistedTokens.size,
            expiredTokens: expiredCount
        };
    }
}
/**
 * 安全性工具類
 */
class SecurityUtils {
    /**
     * 生成安全的隨機字串
     */
    static generateSecureToken(length = 32) {
        return crypto_1.default.randomBytes(length).toString('hex');
    }
    /**
     * 生成 CSRF token
     */
    static generateCSRFToken() {
        return this.generateSecureToken(16);
    }
    /**
     * 驗證 CSRF token
     */
    static validateCSRFToken(token, expectedToken) {
        if (!token || !expectedToken) {
            return false;
        }
        return crypto_1.default.timingSafeEqual(Buffer.from(token, 'hex'), Buffer.from(expectedToken, 'hex'));
    }
    /**
     * 雜湊密碼（如果需要密碼功能）
     */
    static async hashPassword(password) {
        const saltRounds = parseInt(process.env.BCRYPT_ROUNDS || '12');
        return bcrypt_1.default.hash(password, saltRounds);
    }
    /**
     * 驗證密碼
     */
    static async verifyPassword(password, hash) {
        return bcrypt_1.default.compare(password, hash);
    }
    /**
     * 加密敏感數據
     */
    static encrypt(text, secretKey) {
        const key = secretKey ?
            crypto_1.default.scryptSync(secretKey, 'salt', 32) :
            crypto_1.default.scryptSync(process.env.ENCRYPTION_KEY || 'default-key', 'salt', 32);
        const iv = crypto_1.default.randomBytes(16);
        const cipher = crypto_1.default.createCipheriv(this.ENCRYPTION_ALGORITHM, key, iv);
        let encrypted = cipher.update(text, 'utf8', 'hex');
        encrypted += cipher.final('hex');
        const tag = cipher.getAuthTag();
        return {
            encrypted,
            iv: iv.toString('hex'),
            tag: tag.toString('hex')
        };
    }
    /**
     * 解密敏感數據
     */
    static decrypt(encryptedData, secretKey) {
        const key = secretKey ?
            crypto_1.default.scryptSync(secretKey, 'salt', 32) :
            crypto_1.default.scryptSync(process.env.ENCRYPTION_KEY || 'default-key', 'salt', 32);
        const iv = Buffer.from(encryptedData.iv, 'hex');
        const decipher = crypto_1.default.createDecipheriv(this.ENCRYPTION_ALGORITHM, key, iv);
        decipher.setAuthTag(Buffer.from(encryptedData.tag, 'hex'));
        let decrypted = decipher.update(encryptedData.encrypted, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        return decrypted;
    }
    /**
     * 加密個人敏感資料
     */
    static encryptPersonalData(data) {
        if (typeof data !== 'object' || data === null) {
            return data;
        }
        const encrypted = { ...data };
        for (const [key, value] of Object.entries(data)) {
            if (this.isSensitiveField(key) && typeof value === 'string') {
                encrypted[key] = this.encrypt(value);
            }
            else if (typeof value === 'object' && value !== null) {
                encrypted[key] = this.encryptPersonalData(value);
            }
        }
        return encrypted;
    }
    /**
     * 解密個人敏感資料
     */
    static decryptPersonalData(data) {
        if (typeof data !== 'object' || data === null) {
            return data;
        }
        const decrypted = { ...data };
        for (const [key, value] of Object.entries(data)) {
            if (this.isSensitiveField(key) && typeof value === 'object' &&
                value && 'encrypted' in value && 'iv' in value && 'tag' in value) {
                try {
                    decrypted[key] = this.decrypt(value);
                }
                catch (error) {
                    // 如果解密失敗，保持原值
                    decrypted[key] = value;
                }
            }
            else if (typeof value === 'object' && value !== null) {
                decrypted[key] = this.decryptPersonalData(value);
            }
        }
        return decrypted;
    }
    /**
     * 檢查是否為敏感欄位
     */
    static isSensitiveField(fieldName) {
        return this.SENSITIVE_DATA_FIELDS.some(field => fieldName.toLowerCase().includes(field.toLowerCase()));
    }
    /**
     * 遮罩敏感資訊（用於日誌）
     */
    static maskSensitiveData(data) {
        if (typeof data !== 'object' || data === null) {
            return data;
        }
        const masked = { ...data };
        for (const [key, value] of Object.entries(data)) {
            if (this.isSensitiveField(key)) {
                if (typeof value === 'string') {
                    if (key.toLowerCase().includes('phone')) {
                        // 電話號碼遮罩：+852****5678
                        masked[key] = value.replace(/(\+\d{1,3})\d+(\d{4})/, '$1****$2');
                    }
                    else if (key.toLowerCase().includes('email')) {
                        // 電子郵件遮罩：u***@example.com
                        masked[key] = value.replace(/(.{1,3}).*@/, '$1***@');
                    }
                    else {
                        // 其他敏感資料完全遮罩
                        masked[key] = '***';
                    }
                }
                else {
                    masked[key] = '***';
                }
            }
            else if (typeof value === 'object' && value !== null) {
                masked[key] = this.maskSensitiveData(value);
            }
        }
        return masked;
    }
    /**
     * 將 JWT token 加入黑名單
     */
    static blacklistToken(token) {
        this.tokenBlacklist.addToken(token);
    }
    /**
     * 檢查 JWT token 是否被列入黑名單
     */
    static isTokenBlacklisted(token) {
        return this.tokenBlacklist.isBlacklisted(token);
    }
    /**
     * 清理過期的黑名單 token
     */
    static cleanupBlacklist() {
        this.tokenBlacklist.cleanup();
    }
    /**
     * 獲取黑名單統計
     */
    static getBlacklistStats() {
        return this.tokenBlacklist.getStats();
    }
    /**
     * 驗證 IP 地址格式
     */
    static isValidIP(ip) {
        const ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
        const ipv6Regex = /^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;
        return ipv4Regex.test(ip) || ipv6Regex.test(ip);
    }
    /**
     * 清理和驗證用戶輸入
     */
    static sanitizeInput(input) {
        if (typeof input !== 'string') {
            return '';
        }
        // 移除潛在的 XSS 攻擊字符
        return input
            .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
            .replace(/<[^>]*>/g, '')
            .trim();
    }
    /**
     * 驗證電子郵件格式
     */
    static isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }
    /**
     * 生成設備指紋
     */
    static generateDeviceFingerprint(userAgent, ip) {
        const data = `${userAgent}|${ip}`;
        return crypto_1.default.createHash('sha256').update(data).digest('hex');
    }
    /**
     * 檢查密碼強度
     */
    static checkPasswordStrength(password) {
        const feedback = [];
        let score = 0;
        if (password.length >= 8) {
            score += 1;
        }
        else {
            feedback.push('密碼至少需要 8 個字符');
        }
        if (/[a-z]/.test(password)) {
            score += 1;
        }
        else {
            feedback.push('密碼需要包含小寫字母');
        }
        if (/[A-Z]/.test(password)) {
            score += 1;
        }
        else {
            feedback.push('密碼需要包含大寫字母');
        }
        if (/\d/.test(password)) {
            score += 1;
        }
        else {
            feedback.push('密碼需要包含數字');
        }
        if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
            score += 1;
        }
        else {
            feedback.push('密碼需要包含特殊字符');
        }
        return {
            score,
            feedback,
            isStrong: score >= 4
        };
    }
    /**
     * 限制請求頻率的工具
     */
    static createRateLimiter(maxRequests, windowMs) {
        const requests = new Map();
        return (identifier) => {
            const now = Date.now();
            const userLimit = requests.get(identifier);
            if (!userLimit || now > userLimit.resetTime) {
                requests.set(identifier, {
                    count: 1,
                    resetTime: now + windowMs
                });
                return { allowed: true };
            }
            if (userLimit.count >= maxRequests) {
                return {
                    allowed: false,
                    retryAfter: Math.ceil((userLimit.resetTime - now) / 1000)
                };
            }
            userLimit.count++;
            return { allowed: true };
        };
    }
}
exports.SecurityUtils = SecurityUtils;
SecurityUtils.tokenBlacklist = new TokenBlacklist();
SecurityUtils.ENCRYPTION_ALGORITHM = 'aes-256-gcm';
SecurityUtils.HASH_ROUNDS = 12;
SecurityUtils.SENSITIVE_DATA_FIELDS = [
    'password', 'token', 'secret', 'key', 'phoneNumber', 'email', 'ssn', 'id'
];
// 定期清理黑名單
setInterval(() => {
    SecurityUtils.cleanupBlacklist();
}, 60 * 60 * 1000); // 每小時清理一次
exports.default = SecurityUtils;
//# sourceMappingURL=security.js.map