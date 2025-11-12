"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const ContactUnlockService_1 = require("../services/ContactUnlockService");
const auth_1 = require("../middleware/auth");
const logger_1 = require("../utils/logger");
const router = express_1.default.Router();
/**
 * 解鎖外傭聯繫方式
 * POST /api/contacts/unlock
 */
router.post('/unlock', auth_1.authenticateToken, async (req, res) => {
    try {
        const { helperId, contactMethod = 'phone' } = req.body;
        const employerId = req.user.id;
        if (!helperId) {
            return res.status(400).json({
                success: false,
                message: '請提供外傭 ID'
            });
        }
        // 驗證聯繫方式類型
        const validContactMethods = ['phone', 'email', 'whatsapp'];
        if (!validContactMethods.includes(contactMethod)) {
            return res.status(400).json({
                success: false,
                message: '無效的聯繫方式類型'
            });
        }
        const result = await ContactUnlockService_1.ContactUnlockService.unlockContact(employerId, helperId, contactMethod);
        if (!result.success) {
            return res.status(400).json(result);
        }
        res.json({
            success: true,
            data: {
                unlockRecord: result.unlockRecord,
                contactInfo: result.contactInfo
            },
            message: result.message
        });
    }
    catch (error) {
        logger_1.logger.error('Failed to unlock contact', error, {
            userId: req.user?.id,
            body: req.body
        });
        res.status(500).json({
            success: false,
            message: '解鎖聯繫方式失敗'
        });
    }
});
/**
 * 獲取外傭聯繫方式
 * GET /api/contacts/:helperId
 */
router.get('/:helperId', auth_1.authenticateToken, async (req, res) => {
    try {
        const { helperId } = req.params;
        const employerId = req.user.id;
        if (!helperId) {
            return res.status(400).json({
                success: false,
                message: '請提供外傭 ID'
            });
        }
        const contactInfo = await ContactUnlockService_1.ContactUnlockService.getHelperContactInfo(employerId, helperId);
        res.json({
            success: true,
            data: contactInfo,
            message: contactInfo.isUnlocked ? '聯繫方式已解鎖' : '聯繫方式未解鎖'
        });
    }
    catch (error) {
        logger_1.logger.error('Failed to get helper contact info', error, {
            userId: req.user?.id,
            helperId: req.params.helperId
        });
        res.status(500).json({
            success: false,
            message: '獲取聯繫方式失敗'
        });
    }
});
/**
 * 檢查聯繫方式解鎖狀態
 * GET /api/contacts/:helperId/status
 */
router.get('/:helperId/status', auth_1.authenticateToken, async (req, res) => {
    try {
        const { helperId } = req.params;
        const employerId = req.user.id;
        if (!helperId) {
            return res.status(400).json({
                success: false,
                message: '請提供外傭 ID'
            });
        }
        const isUnlocked = await ContactUnlockService_1.ContactUnlockService.isContactUnlocked(employerId, helperId);
        res.json({
            success: true,
            data: {
                isUnlocked,
                helperId
            },
            message: '成功獲取解鎖狀態'
        });
    }
    catch (error) {
        logger_1.logger.error('Failed to check contact unlock status', error, {
            userId: req.user?.id,
            helperId: req.params.helperId
        });
        res.status(500).json({
            success: false,
            message: '檢查解鎖狀態失敗'
        });
    }
});
/**
 * 獲取已解鎖的聯繫方式列表
 * GET /api/contacts/unlocked
 */
router.get('/unlocked', auth_1.authenticateToken, async (req, res) => {
    try {
        const employerId = req.user.id;
        const { limit = 20, offset = 0 } = req.query;
        const result = await ContactUnlockService_1.ContactUnlockService.getUnlockedContacts(employerId, parseInt(limit), parseInt(offset));
        res.json({
            success: true,
            data: result,
            message: '成功獲取已解鎖聯繫方式列表'
        });
    }
    catch (error) {
        logger_1.logger.error('Failed to get unlocked contacts', error, {
            userId: req.user?.id,
            query: req.query
        });
        res.status(500).json({
            success: false,
            message: '獲取已解鎖聯繫方式列表失敗'
        });
    }
});
/**
 * 獲取解鎖統計
 * GET /api/contacts/stats
 */
router.get('/stats', auth_1.authenticateToken, async (req, res) => {
    try {
        const employerId = req.user.id;
        const stats = await ContactUnlockService_1.ContactUnlockService.getUnlockStats(employerId);
        res.json({
            success: true,
            data: stats,
            message: '成功獲取解鎖統計'
        });
    }
    catch (error) {
        logger_1.logger.error('Failed to get unlock stats', error, {
            userId: req.user?.id
        });
        res.status(500).json({
            success: false,
            message: '獲取解鎖統計失敗'
        });
    }
});
/**
 * 批量檢查多個外傭的解鎖狀態
 * POST /api/contacts/check-multiple
 */
router.post('/check-multiple', auth_1.authenticateToken, async (req, res) => {
    try {
        const { helperIds } = req.body;
        const employerId = req.user.id;
        if (!Array.isArray(helperIds) || helperIds.length === 0) {
            return res.status(400).json({
                success: false,
                message: '請提供外傭 ID 列表'
            });
        }
        // 限制批量查詢數量
        if (helperIds.length > 100) {
            return res.status(400).json({
                success: false,
                message: '一次最多只能查詢 100 個外傭'
            });
        }
        const unlockStatus = await ContactUnlockService_1.ContactUnlockService.checkMultipleUnlockStatus(employerId, helperIds);
        res.json({
            success: true,
            data: unlockStatus,
            message: '成功檢查解鎖狀態'
        });
    }
    catch (error) {
        logger_1.logger.error('Failed to check multiple unlock status', error, {
            userId: req.user?.id,
            helperIdsCount: req.body?.helperIds?.length
        });
        res.status(500).json({
            success: false,
            message: '批量檢查解鎖狀態失敗'
        });
    }
});
exports.default = router;
//# sourceMappingURL=contacts.js.map