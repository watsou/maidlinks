"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const AuthService_1 = require("../services/AuthService");
const auth_1 = require("../middleware/auth");
const validation_1 = require("../utils/validation");
const errors_1 = require("../utils/errors");
const logger_1 = require("../utils/logger");
const monitoring_1 = require("../utils/monitoring");
const userMessages_1 = require("../utils/userMessages");
const router = (0, express_1.Router)();
// 速率限制：每分鐘最多 5 次驗證碼請求
const verificationRateLimit = (0, auth_1.createUserRateLimit)(5, 60 * 1000);
// 速率限制：每分鐘最多 10 次登入嘗試
const loginRateLimit = (0, auth_1.createUserRateLimit)(10, 60 * 1000);
/**
 * 發送 WhatsApp 驗證碼
 */
router.post('/send-verification', verificationRateLimit, (0, errors_1.asyncHandler)(async (req, res) => {
    const { phoneNumber } = req.body;
    if (!phoneNumber) {
        return res.status(400).json({
            success: false,
            message: (0, userMessages_1.getUserFriendlyMessage)('REQUIRED_FIELD_MISSING'),
            errorCode: 'REQUIRED_FIELD_MISSING'
        });
    }
    if (!(0, validation_1.validatePhoneNumber)(phoneNumber)) {
        return res.status(400).json({
            success: false,
            message: (0, userMessages_1.getUserFriendlyMessage)('PHONE_NUMBER_INVALID'),
            errorCode: 'PHONE_NUMBER_INVALID'
        });
    }
    logger_1.logger.userAction('anonymous', 'verification_code_request', { phoneNumber });
    const result = await AuthService_1.authService.sendVerificationCode(phoneNumber);
    if (result.success) {
        logger_1.logger.info('Verification code sent successfully', { phoneNumber });
        monitoring_1.systemMonitor.recordRequest(true, 0);
    }
    res.json({
        ...result,
        message: result.success ?
            (0, userMessages_1.getSuccessMessage)('VERIFICATION_CODE_SENT') :
            (0, userMessages_1.getUserFriendlyMessage)('WHATSAPP_SERVICE_UNAVAILABLE')
    });
}));
/**
 * 驗證碼登入/註冊
 */
router.post('/verify-code', loginRateLimit, (0, errors_1.asyncHandler)(async (req, res) => {
    const { phoneNumber, code } = req.body;
    if (!phoneNumber || !code) {
        return res.status(400).json({
            success: false,
            message: (0, userMessages_1.getUserFriendlyMessage)('REQUIRED_FIELD_MISSING'),
            errorCode: 'REQUIRED_FIELD_MISSING'
        });
    }
    if (!(0, validation_1.validatePhoneNumber)(phoneNumber)) {
        return res.status(400).json({
            success: false,
            message: (0, userMessages_1.getUserFriendlyMessage)('PHONE_NUMBER_INVALID'),
            errorCode: 'PHONE_NUMBER_INVALID'
        });
    }
    if (!/^\d{6}$/.test(code)) {
        return res.status(400).json({
            success: false,
            message: (0, userMessages_1.getUserFriendlyMessage)('VERIFICATION_CODE_INVALID'),
            errorCode: 'VERIFICATION_CODE_INVALID'
        });
    }
    logger_1.logger.userAction('anonymous', 'login_attempt', { phoneNumber });
    monitoring_1.systemMonitor.recordUserActivity('login_attempt');
    const result = await AuthService_1.authService.verifyCode(phoneNumber, code);
    if (result.success) {
        logger_1.logger.userAction(result.user?.id || 'unknown', 'login_success', { phoneNumber });
        monitoring_1.systemMonitor.recordUserActivity('login_success');
        monitoring_1.BusinessMetrics.recordSuccessfulLogin((result.user?.userType || 'employer'));
        if (result.isNewUser) {
            monitoring_1.BusinessMetrics.recordUserRegistration((result.user?.userType || 'employer'));
        }
    }
    res.json({
        ...result,
        message: result.success ?
            (0, userMessages_1.getSuccessMessage)(result.isNewUser ? 'REGISTRATION_SUCCESS' : 'LOGIN_SUCCESS') :
            (0, userMessages_1.getUserFriendlyMessage)(result.errorCode || 'VERIFICATION_CODE_INVALID')
    });
}));
/**
 * Facebook OAuth 登入
 */
router.post('/facebook', loginRateLimit, async (req, res) => {
    try {
        const { accessToken } = req.body;
        if (!accessToken) {
            return res.status(400).json({
                success: false,
                message: '請提供 Facebook access token'
            });
        }
        const result = await AuthService_1.authService.authenticateWithFacebook(accessToken);
        res.json(result);
    }
    catch (error) {
        console.error('Facebook auth error:', error);
        res.status(500).json({
            success: false,
            message: '系統錯誤，請稍後再試'
        });
    }
});
/**
 * 刷新 access token
 */
router.post('/refresh', async (req, res) => {
    try {
        const { refreshToken } = req.body;
        if (!refreshToken) {
            return res.status(400).json({
                success: false,
                message: '請提供 refresh token'
            });
        }
        const result = await AuthService_1.authService.refreshSession(refreshToken);
        if (!result.success) {
            return res.status(401).json(result);
        }
        res.json(result);
    }
    catch (error) {
        console.error('Refresh token error:', error);
        res.status(500).json({
            success: false,
            message: '系統錯誤，請稍後再試'
        });
    }
});
/**
 * 登出
 */
router.post('/logout', auth_1.authenticateToken, async (req, res) => {
    try {
        const { refreshToken } = req.body;
        if (!refreshToken) {
            return res.status(400).json({
                success: false,
                message: '請提供 refresh token'
            });
        }
        const result = await AuthService_1.authService.logout(refreshToken);
        res.json(result);
    }
    catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({
            success: false,
            message: '系統錯誤，請稍後再試'
        });
    }
});
/**
 * 登出所有設備
 */
router.post('/logout-all', auth_1.authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const result = await AuthService_1.authService.logoutAllDevices(userId);
        res.json(result);
    }
    catch (error) {
        console.error('Logout all error:', error);
        res.status(500).json({
            success: false,
            message: '系統錯誤，請稍後再試'
        });
    }
});
/**
 * 獲取當前用戶資訊
 */
router.get('/me', auth_1.authenticateToken, async (req, res) => {
    try {
        res.json({
            success: true,
            user: req.user
        });
    }
    catch (error) {
        console.error('Get user info error:', error);
        res.status(500).json({
            success: false,
            message: '系統錯誤，請稍後再試'
        });
    }
});
/**
 * 獲取用戶的活躍 session 列表
 */
router.get('/sessions', auth_1.authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const sessions = await AuthService_1.authService.getUserSessions(userId);
        res.json({
            success: true,
            sessions
        });
    }
    catch (error) {
        console.error('Get sessions error:', error);
        res.status(500).json({
            success: false,
            message: '系統錯誤，請稍後再試'
        });
    }
});
/**
 * 檢查 WhatsApp 服務狀態
 */
router.get('/whatsapp-status', async (req, res) => {
    try {
        const status = await AuthService_1.authService.checkWhatsAppStatus();
        res.json({
            success: true,
            whatsapp: status
        });
    }
    catch (error) {
        console.error('WhatsApp status error:', error);
        res.status(500).json({
            success: false,
            message: '系統錯誤，請稍後再試'
        });
    }
});
exports.default = router;
//# sourceMappingURL=auth.js.map