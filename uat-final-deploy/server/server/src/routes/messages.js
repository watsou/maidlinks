"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const MessagingService_1 = require("../services/MessagingService");
const ContentModerationService_1 = require("../services/ContentModerationService");
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// 所有路由都需要身份驗證
router.use(auth_1.authenticateToken);
/**
 * 發送訊息
 * POST /api/messages
 */
router.post('/', async (req, res) => {
    try {
        const { toUserId, content } = req.body;
        const fromUserId = req.user?.id;
        if (!fromUserId) {
            return res.status(401).json({
                success: false,
                error: '未授權'
            });
        }
        const message = await MessagingService_1.messagingService.sendMessage(fromUserId, toUserId, content);
        res.json({
            success: true,
            data: message,
            message: '訊息發送成功'
        });
    }
    catch (error) {
        console.error('Send message error:', error);
        // 處理特定錯誤碼
        if (error.errors && error.errors[0]?.code === 'MESSAGE_LIMIT_REACHED') {
            return res.status(403).json({
                success: false,
                error: error.message || '已達到訊息限制',
                code: 'MESSAGE_LIMIT_REACHED'
            });
        }
        if (error.errors && error.errors[0]?.code === 'NUMBERS_NOT_ALLOWED') {
            return res.status(400).json({
                success: false,
                error: error.message || '訊息內容包含數字',
                code: 'NUMBERS_NOT_ALLOWED'
            });
        }
        res.status(400).json({
            success: false,
            error: error.message || '發送訊息失敗'
        });
    }
});
/**
 * 獲取對話訊息
 * GET /api/messages/conversation/:userId
 */
router.get('/conversation/:userId', async (req, res) => {
    try {
        const { userId: otherUserId } = req.params;
        const { limit = '50', offset = '0' } = req.query;
        const currentUserId = req.user?.id;
        if (!currentUserId) {
            return res.status(401).json({
                success: false,
                error: '未授權'
            });
        }
        const messages = await MessagingService_1.messagingService.getConversation(currentUserId, otherUserId, parseInt(limit), parseInt(offset));
        res.json({
            success: true,
            data: messages,
            message: '獲取對話成功'
        });
    }
    catch (error) {
        console.error('Get conversation error:', error);
        res.status(400).json({
            success: false,
            error: error.message || '獲取對話失敗'
        });
    }
});
/**
 * 獲取所有對話列表
 * GET /api/messages/conversations
 */
router.get('/conversations', async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({
                success: false,
                error: '未授權'
            });
        }
        const conversations = await MessagingService_1.messagingService.getConversations(userId);
        res.json({
            success: true,
            data: conversations,
            message: '獲取對話列表成功'
        });
    }
    catch (error) {
        console.error('Get conversations error:', error);
        res.status(400).json({
            success: false,
            error: error.message || '獲取對話列表失敗'
        });
    }
});
/**
 * 標記訊息為已讀
 * PUT /api/messages/:messageId/read
 */
router.put('/:messageId/read', async (req, res) => {
    try {
        const { messageId } = req.params;
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({
                success: false,
                error: '未授權'
            });
        }
        // 檢查用戶是否有權限操作此訊息
        const canAccess = await MessagingService_1.messagingService.canUserAccessMessage(userId, messageId);
        if (!canAccess) {
            return res.status(403).json({
                success: false,
                error: '無權限操作此訊息'
            });
        }
        await MessagingService_1.messagingService.markAsRead(messageId);
        res.json({
            success: true,
            message: '標記已讀成功'
        });
    }
    catch (error) {
        console.error('Mark as read error:', error);
        res.status(400).json({
            success: false,
            error: error.message || '標記已讀失敗'
        });
    }
});
/**
 * 標記對話為已讀
 * PUT /api/messages/conversation/:userId/read
 */
router.put('/conversation/:userId/read', async (req, res) => {
    try {
        const { userId: otherUserId } = req.params;
        const currentUserId = req.user?.id;
        if (!currentUserId) {
            return res.status(401).json({
                success: false,
                error: '未授權'
            });
        }
        await MessagingService_1.messagingService.markConversationAsRead(currentUserId, otherUserId);
        res.json({
            success: true,
            message: '標記對話已讀成功'
        });
    }
    catch (error) {
        console.error('Mark conversation as read error:', error);
        res.status(400).json({
            success: false,
            error: error.message || '標記對話已讀失敗'
        });
    }
});
/**
 * 獲取回覆率統計
 * GET /api/messages/stats/reply-rate
 */
router.get('/stats/reply-rate', async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({
                success: false,
                error: '未授權'
            });
        }
        const stats = await MessagingService_1.messagingService.getReplyRateStats(userId);
        res.json({
            success: true,
            data: stats,
            message: '獲取回覆率統計成功'
        });
    }
    catch (error) {
        console.error('Get reply rate stats error:', error);
        res.status(400).json({
            success: false,
            error: error.message || '獲取回覆率統計失敗'
        });
    }
});
/**
 * 獲取訊息統計
 * GET /api/messages/stats
 */
router.get('/stats', async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({
                success: false,
                error: '未授權'
            });
        }
        const stats = await MessagingService_1.messagingService.getMessageStats(userId);
        res.json({
            success: true,
            data: stats,
            message: '獲取訊息統計成功'
        });
    }
    catch (error) {
        console.error('Get message stats error:', error);
        res.status(400).json({
            success: false,
            error: error.message || '獲取訊息統計失敗'
        });
    }
});
/**
 * 更新回覆率
 * PUT /api/messages/reply-rate
 */
router.put('/reply-rate', async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({
                success: false,
                error: '未授權'
            });
        }
        const replyRate = await MessagingService_1.messagingService.updateReplyRate(userId);
        res.json({
            success: true,
            data: { replyRate },
            message: '更新回覆率成功'
        });
    }
    catch (error) {
        console.error('Update reply rate error:', error);
        res.status(400).json({
            success: false,
            error: error.message || '更新回覆率失敗'
        });
    }
});
/**
 * 檢查訊息限制狀態
 * GET /api/messages/limit-status/:helperId
 */
router.get('/limit-status/:helperId', async (req, res) => {
    try {
        const { helperId } = req.params;
        const employerId = req.user?.id;
        if (!employerId) {
            return res.status(401).json({
                success: false,
                error: '未授權'
            });
        }
        const status = await MessagingService_1.messagingService.checkMessageLimit(employerId, helperId);
        res.json({
            success: true,
            data: status,
            message: '獲取訊息限制狀態成功'
        });
    }
    catch (error) {
        console.error('Check message limit error:', error);
        res.status(400).json({
            success: false,
            error: error.message || '獲取訊息限制狀態失敗'
        });
    }
});
/**
 * 獲取對話狀態
 * GET /api/messages/conversation-status/:helperId
 */
router.get('/conversation-status/:helperId', async (req, res) => {
    try {
        const { helperId } = req.params;
        const employerId = req.user?.id;
        if (!employerId) {
            return res.status(401).json({
                success: false,
                error: '未授權'
            });
        }
        const status = await MessagingService_1.messagingService.getConversationStatus(employerId, helperId);
        res.json({
            success: true,
            data: status,
            message: '獲取對話狀態成功'
        });
    }
    catch (error) {
        console.error('Get conversation status error:', error);
        res.status(400).json({
            success: false,
            error: error.message || '獲取對話狀態失敗'
        });
    }
});
exports.default = router;
/*
*
 * 舉報訊息
 * POST /api/messages/:messageId/report
 */
router.post('/:messageId/report', async (req, res) => {
    try {
        const { messageId } = req.params;
        const { reason, description } = req.body;
        const reporterId = req.user?.id;
        if (!reporterId) {
            return res.status(401).json({
                success: false,
                error: '未授權'
            });
        }
        if (!reason) {
            return res.status(400).json({
                success: false,
                error: '舉報原因不能為空'
            });
        }
        const report = await ContentModerationService_1.ContentModerationService.reportMessage(messageId, reporterId, reason, description);
        res.json({
            success: true,
            data: report,
            message: '舉報成功，我們會盡快處理'
        });
    }
    catch (error) {
        console.error('Report message error:', error);
        res.status(400).json({
            success: false,
            error: error.message || '舉報失敗'
        });
    }
});
/**
 * 獲取舉報列表（管理員用）
 * GET /api/messages/reports
 */
router.get('/reports', async (req, res) => {
    try {
        const userId = req.user?.id;
        const { status, limit = '50', offset = '0' } = req.query;
        if (!userId) {
            return res.status(401).json({
                success: false,
                error: '未授權'
            });
        }
        // TODO: 檢查用戶是否為管理員
        // 這裡應該添加管理員權限檢查
        const reports = await ContentModerationService_1.ContentModerationService.getReports(status, parseInt(limit), parseInt(offset));
        res.json({
            success: true,
            data: reports,
            message: '獲取舉報列表成功'
        });
    }
    catch (error) {
        console.error('Get reports error:', error);
        res.status(400).json({
            success: false,
            error: error.message || '獲取舉報列表失敗'
        });
    }
});
/**
 * 處理舉報（管理員用）
 * PUT /api/messages/reports/:reportId
 */
router.put('/reports/:reportId', async (req, res) => {
    try {
        const { reportId } = req.params;
        const { action, notes } = req.body;
        const reviewerId = req.user?.id;
        if (!reviewerId) {
            return res.status(401).json({
                success: false,
                error: '未授權'
            });
        }
        if (!action || !['resolved', 'dismissed'].includes(action)) {
            return res.status(400).json({
                success: false,
                error: '處理動作必須是 resolved 或 dismissed'
            });
        }
        // TODO: 檢查用戶是否為管理員
        // 這裡應該添加管理員權限檢查
        await ContentModerationService_1.ContentModerationService.handleReport(reportId, reviewerId, action, notes);
        res.json({
            success: true,
            message: '處理舉報成功'
        });
    }
    catch (error) {
        console.error('Handle report error:', error);
        res.status(400).json({
            success: false,
            error: error.message || '處理舉報失敗'
        });
    }
});
/**
 * 獲取敏感詞列表（管理員用）
 * GET /api/messages/moderation/sensitive-words
 */
router.get('/moderation/sensitive-words', async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({
                success: false,
                error: '未授權'
            });
        }
        // TODO: 檢查用戶是否為管理員
        const words = await ContentModerationService_1.ContentModerationService.getSensitiveWords();
        res.json({
            success: true,
            data: words,
            message: '獲取敏感詞列表成功'
        });
    }
    catch (error) {
        console.error('Get sensitive words error:', error);
        res.status(400).json({
            success: false,
            error: error.message || '獲取敏感詞列表失敗'
        });
    }
});
/**
 * 添加敏感詞（管理員用）
 * POST /api/messages/moderation/sensitive-words
 */
router.post('/moderation/sensitive-words', async (req, res) => {
    try {
        const { word } = req.body;
        const adminId = req.user?.id;
        if (!adminId) {
            return res.status(401).json({
                success: false,
                error: '未授權'
            });
        }
        if (!word) {
            return res.status(400).json({
                success: false,
                error: '敏感詞不能為空'
            });
        }
        // TODO: 檢查用戶是否為管理員
        await ContentModerationService_1.ContentModerationService.addSensitiveWord(word, adminId);
        res.json({
            success: true,
            message: '添加敏感詞成功'
        });
    }
    catch (error) {
        console.error('Add sensitive word error:', error);
        res.status(400).json({
            success: false,
            error: error.message || '添加敏感詞失敗'
        });
    }
});
/**
 * 移除敏感詞（管理員用）
 * DELETE /api/messages/moderation/sensitive-words/:word
 */
router.delete('/moderation/sensitive-words/:word', async (req, res) => {
    try {
        const { word } = req.params;
        const adminId = req.user?.id;
        if (!adminId) {
            return res.status(401).json({
                success: false,
                error: '未授權'
            });
        }
        // TODO: 檢查用戶是否為管理員
        await ContentModerationService_1.ContentModerationService.removeSensitiveWord(decodeURIComponent(word));
        res.json({
            success: true,
            message: '移除敏感詞成功'
        });
    }
    catch (error) {
        console.error('Remove sensitive word error:', error);
        res.status(400).json({
            success: false,
            error: error.message || '移除敏感詞失敗'
        });
    }
});
//# sourceMappingURL=messages.js.map