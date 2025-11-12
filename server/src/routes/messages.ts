import express, { Request, Response } from 'express';
import { messagingService } from '../services/MessagingService';
import { ContentModerationService } from '../services/ContentModerationService';
import { authenticateToken } from '../middleware/auth';
import { ApiResponse } from '@shared/types';

const router = express.Router();

// 所有路由都需要身份驗證
router.use(authenticateToken);

/**
 * 發送訊息
 * POST /api/messages
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { toUserId, content } = req.body;
    const fromUserId = req.user?.id;

    if (!fromUserId) {
      return res.status(401).json({
        success: false,
        error: '未授權'
      } as ApiResponse);
    }

    const message = await messagingService.sendMessage(fromUserId, toUserId, content);

    res.json({
      success: true,
      data: message,
      message: '訊息發送成功'
    } as ApiResponse);
  } catch (error: any) {
    console.error('Send message error:', error);
    
    // 處理特定錯誤碼
    if (error.errors && error.errors[0]?.code === 'MESSAGE_LIMIT_REACHED') {
      return res.status(403).json({
        success: false,
        error: error.message || '已達到訊息限制',
        code: 'MESSAGE_LIMIT_REACHED'
      } as ApiResponse);
    }
    
    if (error.errors && error.errors[0]?.code === 'NUMBERS_NOT_ALLOWED') {
      return res.status(400).json({
        success: false,
        error: error.message || '訊息內容包含數字',
        code: 'NUMBERS_NOT_ALLOWED'
      } as ApiResponse);
    }
    
    res.status(400).json({
      success: false,
      error: error.message || '發送訊息失敗'
    } as ApiResponse);
  }
});

/**
 * 獲取對話訊息
 * GET /api/messages/conversation/:userId
 */
router.get('/conversation/:userId', async (req: Request, res: Response) => {
  try {
    const { userId: otherUserId } = req.params;
    const { limit = '50', offset = '0' } = req.query;
    const currentUserId = req.user?.id;

    if (!currentUserId) {
      return res.status(401).json({
        success: false,
        error: '未授權'
      } as ApiResponse);
    }

    const messages = await messagingService.getConversation(
      currentUserId,
      otherUserId,
      parseInt(limit as string),
      parseInt(offset as string)
    );

    res.json({
      success: true,
      data: messages,
      message: '獲取對話成功'
    } as ApiResponse);
  } catch (error: any) {
    console.error('Get conversation error:', error);
    res.status(400).json({
      success: false,
      error: error.message || '獲取對話失敗'
    } as ApiResponse);
  }
});

/**
 * 獲取所有對話列表
 * GET /api/messages/conversations
 */
router.get('/conversations', async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: '未授權'
      } as ApiResponse);
    }

    const conversations = await messagingService.getConversations(userId);

    res.json({
      success: true,
      data: conversations,
      message: '獲取對話列表成功'
    } as ApiResponse);
  } catch (error: any) {
    console.error('Get conversations error:', error);
    res.status(400).json({
      success: false,
      error: error.message || '獲取對話列表失敗'
    } as ApiResponse);
  }
});

/**
 * 標記訊息為已讀
 * PUT /api/messages/:messageId/read
 */
router.put('/:messageId/read', async (req: Request, res: Response) => {
  try {
    const { messageId } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: '未授權'
      } as ApiResponse);
    }

    // 檢查用戶是否有權限操作此訊息
    const canAccess = await messagingService.canUserAccessMessage(userId, messageId);
    if (!canAccess) {
      return res.status(403).json({
        success: false,
        error: '無權限操作此訊息'
      } as ApiResponse);
    }

    await messagingService.markAsRead(messageId);

    res.json({
      success: true,
      message: '標記已讀成功'
    } as ApiResponse);
  } catch (error: any) {
    console.error('Mark as read error:', error);
    res.status(400).json({
      success: false,
      error: error.message || '標記已讀失敗'
    } as ApiResponse);
  }
});

/**
 * 標記對話為已讀
 * PUT /api/messages/conversation/:userId/read
 */
router.put('/conversation/:userId/read', async (req: Request, res: Response) => {
  try {
    const { userId: otherUserId } = req.params;
    const currentUserId = req.user?.id;

    if (!currentUserId) {
      return res.status(401).json({
        success: false,
        error: '未授權'
      } as ApiResponse);
    }

    await messagingService.markConversationAsRead(currentUserId, otherUserId);

    res.json({
      success: true,
      message: '標記對話已讀成功'
    } as ApiResponse);
  } catch (error: any) {
    console.error('Mark conversation as read error:', error);
    res.status(400).json({
      success: false,
      error: error.message || '標記對話已讀失敗'
    } as ApiResponse);
  }
});

/**
 * 獲取回覆率統計
 * GET /api/messages/stats/reply-rate
 */
router.get('/stats/reply-rate', async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: '未授權'
      } as ApiResponse);
    }

    const stats = await messagingService.getReplyRateStats(userId);

    res.json({
      success: true,
      data: stats,
      message: '獲取回覆率統計成功'
    } as ApiResponse);
  } catch (error: any) {
    console.error('Get reply rate stats error:', error);
    res.status(400).json({
      success: false,
      error: error.message || '獲取回覆率統計失敗'
    } as ApiResponse);
  }
});

/**
 * 獲取訊息統計
 * GET /api/messages/stats
 */
router.get('/stats', async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: '未授權'
      } as ApiResponse);
    }

    const stats = await messagingService.getMessageStats(userId);

    res.json({
      success: true,
      data: stats,
      message: '獲取訊息統計成功'
    } as ApiResponse);
  } catch (error: any) {
    console.error('Get message stats error:', error);
    res.status(400).json({
      success: false,
      error: error.message || '獲取訊息統計失敗'
    } as ApiResponse);
  }
});

/**
 * 更新回覆率
 * PUT /api/messages/reply-rate
 */
router.put('/reply-rate', async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: '未授權'
      } as ApiResponse);
    }

    const replyRate = await messagingService.updateReplyRate(userId);

    res.json({
      success: true,
      data: { replyRate },
      message: '更新回覆率成功'
    } as ApiResponse);
  } catch (error: any) {
    console.error('Update reply rate error:', error);
    res.status(400).json({
      success: false,
      error: error.message || '更新回覆率失敗'
    } as ApiResponse);
  }
});

/**
 * 檢查訊息限制狀態
 * GET /api/messages/limit-status/:helperId
 */
router.get('/limit-status/:helperId', async (req: Request, res: Response) => {
  try {
    const { helperId } = req.params;
    const employerId = req.user?.id;

    if (!employerId) {
      return res.status(401).json({
        success: false,
        error: '未授權'
      } as ApiResponse);
    }

    const status = await messagingService.checkMessageLimit(employerId, helperId);

    res.json({
      success: true,
      data: status,
      message: '獲取訊息限制狀態成功'
    } as ApiResponse);
  } catch (error: any) {
    console.error('Check message limit error:', error);
    res.status(400).json({
      success: false,
      error: error.message || '獲取訊息限制狀態失敗'
    } as ApiResponse);
  }
});

/**
 * 獲取對話狀態
 * GET /api/messages/conversation-status/:helperId
 */
router.get('/conversation-status/:helperId', async (req: Request, res: Response) => {
  try {
    const { helperId } = req.params;
    const employerId = req.user?.id;

    if (!employerId) {
      return res.status(401).json({
        success: false,
        error: '未授權'
      } as ApiResponse);
    }

    const status = await messagingService.getConversationStatus(employerId, helperId);

    res.json({
      success: true,
      data: status,
      message: '獲取對話狀態成功'
    } as ApiResponse);
  } catch (error: any) {
    console.error('Get conversation status error:', error);
    res.status(400).json({
      success: false,
      error: error.message || '獲取對話狀態失敗'
    } as ApiResponse);
  }
});

export default router;
/*
*
 * 舉報訊息
 * POST /api/messages/:messageId/report
 */
router.post('/:messageId/report', async (req: Request, res: Response) => {
  try {
    const { messageId } = req.params;
    const { reason, description } = req.body;
    const reporterId = req.user?.id;

    if (!reporterId) {
      return res.status(401).json({
        success: false,
        error: '未授權'
      } as ApiResponse);
    }

    if (!reason) {
      return res.status(400).json({
        success: false,
        error: '舉報原因不能為空'
      } as ApiResponse);
    }

    const report = await ContentModerationService.reportMessage(
      messageId,
      reporterId,
      reason,
      description
    );

    res.json({
      success: true,
      data: report,
      message: '舉報成功，我們會盡快處理'
    } as ApiResponse);
  } catch (error: any) {
    console.error('Report message error:', error);
    res.status(400).json({
      success: false,
      error: error.message || '舉報失敗'
    } as ApiResponse);
  }
});

/**
 * 獲取舉報列表（管理員用）
 * GET /api/messages/reports
 */
router.get('/reports', async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const { status, limit = '50', offset = '0' } = req.query;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: '未授權'
      } as ApiResponse);
    }

    // TODO: 檢查用戶是否為管理員
    // 這裡應該添加管理員權限檢查

    const reports = await ContentModerationService.getReports(
      status as any,
      parseInt(limit as string),
      parseInt(offset as string)
    );

    res.json({
      success: true,
      data: reports,
      message: '獲取舉報列表成功'
    } as ApiResponse);
  } catch (error: any) {
    console.error('Get reports error:', error);
    res.status(400).json({
      success: false,
      error: error.message || '獲取舉報列表失敗'
    } as ApiResponse);
  }
});

/**
 * 處理舉報（管理員用）
 * PUT /api/messages/reports/:reportId
 */
router.put('/reports/:reportId', async (req: Request, res: Response) => {
  try {
    const { reportId } = req.params;
    const { action, notes } = req.body;
    const reviewerId = req.user?.id;

    if (!reviewerId) {
      return res.status(401).json({
        success: false,
        error: '未授權'
      } as ApiResponse);
    }

    if (!action || !['resolved', 'dismissed'].includes(action)) {
      return res.status(400).json({
        success: false,
        error: '處理動作必須是 resolved 或 dismissed'
      } as ApiResponse);
    }

    // TODO: 檢查用戶是否為管理員
    // 這裡應該添加管理員權限檢查

    await ContentModerationService.handleReport(reportId, reviewerId, action, notes);

    res.json({
      success: true,
      message: '處理舉報成功'
    } as ApiResponse);
  } catch (error: any) {
    console.error('Handle report error:', error);
    res.status(400).json({
      success: false,
      error: error.message || '處理舉報失敗'
    } as ApiResponse);
  }
});

/**
 * 獲取敏感詞列表（管理員用）
 * GET /api/messages/moderation/sensitive-words
 */
router.get('/moderation/sensitive-words', async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: '未授權'
      } as ApiResponse);
    }

    // TODO: 檢查用戶是否為管理員

    const words = await ContentModerationService.getSensitiveWords();

    res.json({
      success: true,
      data: words,
      message: '獲取敏感詞列表成功'
    } as ApiResponse);
  } catch (error: any) {
    console.error('Get sensitive words error:', error);
    res.status(400).json({
      success: false,
      error: error.message || '獲取敏感詞列表失敗'
    } as ApiResponse);
  }
});

/**
 * 添加敏感詞（管理員用）
 * POST /api/messages/moderation/sensitive-words
 */
router.post('/moderation/sensitive-words', async (req: Request, res: Response) => {
  try {
    const { word } = req.body;
    const adminId = req.user?.id;

    if (!adminId) {
      return res.status(401).json({
        success: false,
        error: '未授權'
      } as ApiResponse);
    }

    if (!word) {
      return res.status(400).json({
        success: false,
        error: '敏感詞不能為空'
      } as ApiResponse);
    }

    // TODO: 檢查用戶是否為管理員

    await ContentModerationService.addSensitiveWord(word, adminId);

    res.json({
      success: true,
      message: '添加敏感詞成功'
    } as ApiResponse);
  } catch (error: any) {
    console.error('Add sensitive word error:', error);
    res.status(400).json({
      success: false,
      error: error.message || '添加敏感詞失敗'
    } as ApiResponse);
  }
});

/**
 * 移除敏感詞（管理員用）
 * DELETE /api/messages/moderation/sensitive-words/:word
 */
router.delete('/moderation/sensitive-words/:word', async (req: Request, res: Response) => {
  try {
    const { word } = req.params;
    const adminId = req.user?.id;

    if (!adminId) {
      return res.status(401).json({
        success: false,
        error: '未授權'
      } as ApiResponse);
    }

    // TODO: 檢查用戶是否為管理員

    await ContentModerationService.removeSensitiveWord(decodeURIComponent(word));

    res.json({
      success: true,
      message: '移除敏感詞成功'
    } as ApiResponse);
  } catch (error: any) {
    console.error('Remove sensitive word error:', error);
    res.status(400).json({
      success: false,
      error: error.message || '移除敏感詞失敗'
    } as ApiResponse);
  }
});
