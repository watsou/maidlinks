"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authErrorHandler = exports.createUserRateLimit = exports.requireOwnership = exports.requireVerified = exports.requireUserType = exports.optionalAuth = exports.authenticateToken = void 0;
const AuthService_1 = require("../services/AuthService");
const security_1 = require("../utils/security");
/**
 * JWT 驗證中間件
 */
const authenticateToken = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN
        if (!token) {
            res.status(401).json({
                success: false,
                message: '未提供驗證 token'
            });
            return;
        }
        // 檢查 token 是否在黑名單中
        if (security_1.SecurityUtils.isTokenBlacklisted(token)) {
            res.status(401).json({
                success: false,
                message: 'Token 已失效'
            });
            return;
        }
        // 驗證 JWT token
        const user = await AuthService_1.authService.verifyJWT(token);
        if (!user) {
            res.status(401).json({
                success: false,
                message: 'Token 無效或已過期'
            });
            return;
        }
        // 將用戶資訊和 token 附加到請求物件
        req.user = user;
        req.token = token;
        next();
    }
    catch (error) {
        console.error('Authentication error:', error);
        res.status(401).json({
            success: false,
            message: '驗證失敗'
        });
    }
};
exports.authenticateToken = authenticateToken;
/**
 * 可選的 JWT 驗證中間件（不強制要求登入）
 */
const optionalAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        const token = authHeader && authHeader.split(' ')[1];
        if (token) {
            const user = await AuthService_1.authService.verifyJWT(token);
            if (user) {
                req.user = user;
                req.token = token;
            }
        }
        next();
    }
    catch (error) {
        // 忽略錯誤，繼續處理請求
        next();
    }
};
exports.optionalAuth = optionalAuth;
/**
 * 檢查用戶類型的中間件
 */
const requireUserType = (userType) => {
    return (req, res, next) => {
        if (!req.user) {
            res.status(401).json({
                success: false,
                message: '需要登入'
            });
            return;
        }
        if (req.user.userType !== userType) {
            res.status(403).json({
                success: false,
                message: `此功能僅限 ${userType === 'employer' ? '僱主' : '外傭'} 使用`
            });
            return;
        }
        next();
    };
};
exports.requireUserType = requireUserType;
/**
 * 檢查用戶是否已驗證的中間件
 */
const requireVerified = (req, res, next) => {
    if (!req.user) {
        res.status(401).json({
            success: false,
            message: '需要登入'
        });
        return;
    }
    if (!req.user.isVerified) {
        res.status(403).json({
            success: false,
            message: '帳戶尚未驗證，請先完成驗證'
        });
        return;
    }
    next();
};
exports.requireVerified = requireVerified;
/**
 * 檢查是否為資源擁有者的中間件
 */
const requireOwnership = (userIdParam = 'userId') => {
    return (req, res, next) => {
        if (!req.user) {
            res.status(401).json({
                success: false,
                message: '需要登入'
            });
            return;
        }
        const resourceUserId = req.params[userIdParam];
        if (!resourceUserId || req.user.id !== resourceUserId) {
            res.status(403).json({
                success: false,
                message: '無權限存取此資源'
            });
            return;
        }
        next();
    };
};
exports.requireOwnership = requireOwnership;
/**
 * 速率限制中間件（基於用戶）
 */
const createUserRateLimit = (maxRequests, windowMs) => {
    const userRequests = new Map();
    return (req, res, next) => {
        const userId = req.user?.id || req.ip || 'anonymous';
        const now = Date.now();
        const userLimit = userRequests.get(userId);
        if (!userLimit || now > userLimit.resetTime) {
            // 重置或初始化計數器
            userRequests.set(userId, {
                count: 1,
                resetTime: now + windowMs
            });
            next();
            return;
        }
        if (userLimit.count >= maxRequests) {
            res.status(429).json({
                success: false,
                message: '請求過於頻繁，請稍後再試',
                retryAfter: Math.ceil((userLimit.resetTime - now) / 1000)
            });
            return;
        }
        userLimit.count++;
        next();
    };
};
exports.createUserRateLimit = createUserRateLimit;
/**
 * 錯誤處理中間件
 */
const authErrorHandler = (error, req, res, next) => {
    if (error.name === 'JsonWebTokenError') {
        res.status(401).json({
            success: false,
            message: 'Token 格式錯誤'
        });
        return;
    }
    if (error.name === 'TokenExpiredError') {
        res.status(401).json({
            success: false,
            message: 'Token 已過期'
        });
        return;
    }
    next(error);
};
exports.authErrorHandler = authErrorHandler;
//# sourceMappingURL=auth.js.map