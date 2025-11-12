import express, { Request, Response } from 'express';
import { SubscriptionService } from '../services/SubscriptionService';
import { PaymentService } from '../services/PaymentService';
import { authenticateToken } from '../middleware/auth';
import { logger } from '../utils/logger';
import { ValidationError, NotFoundError } from '../utils/errors';

const router = express.Router();

/**
 * 獲取所有可用的訂閱方案
 * GET /api/subscriptions/plans
 */
router.get('/plans', async (req: Request, res: Response) => {
  try {
    const plans = await SubscriptionService.getAvailablePlans();
    
    res.json({
      success: true,
      data: plans,
      message: '成功獲取訂閱方案'
    });
  } catch (error: any) {
    logger.error('Failed to get subscription plans', error);
    res.status(500).json({
      success: false,
      message: '獲取訂閱方案失敗'
    });
  }
});

/**
 * 創建訂閱
 * POST /api/subscriptions
 */
router.post('/', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { planId, paymentMethod } = req.body;
    const userId = req.user!.id;

    if (!planId || !paymentMethod) {
      return res.status(400).json({
        success: false,
        message: '請提供訂閱方案和付款方式'
      });
    }

    const result = await SubscriptionService.createSubscription(
      userId,
      planId,
      paymentMethod
    );

    if (!result.success) {
      return res.status(400).json(result);
    }

    // 如果需要處理付款，創建付款會話
    if (result.payment) {
      const paymentSession = await PaymentService.createPaymentSession(
        result.payment,
        paymentMethod
      );

      res.json({
        success: true,
        data: {
          subscription: result.subscription,
          payment: result.payment,
          paymentSession
        },
        message: result.message
      });
    } else {
      res.json(result);
    }

  } catch (error: any) {
    logger.error('Failed to create subscription', error, {
      userId: req.user?.id,
      body: req.body
    });

    if (error instanceof ValidationError) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    res.status(500).json({
      success: false,
      message: '創建訂閱失敗'
    });
  }
});

/**
 * 獲取用戶當前訂閱狀態
 * GET /api/subscriptions/status
 */
router.get('/status', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    const subscriptionStatus = await SubscriptionService.checkUserSubscription(userId);

    res.json({
      success: true,
      data: subscriptionStatus,
      message: '成功獲取訂閱狀態'
    });
  } catch (error: any) {
    logger.error('Failed to get subscription status', error, {
      userId: req.user?.id
    });

    res.status(500).json({
      success: false,
      message: '獲取訂閱狀態失敗'
    });
  }
});

/**
 * 獲取用戶訂閱歷史
 * GET /api/subscriptions/history
 */
router.get('/history', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    const { SubscriptionModel } = await import('../models/Subscription');
    const subscriptions = await SubscriptionModel.getUserSubscriptionHistory(userId);

    res.json({
      success: true,
      data: subscriptions,
      message: '成功獲取訂閱歷史'
    });
  } catch (error: any) {
    logger.error('Failed to get subscription history', error, {
      userId: req.user?.id
    });

    res.status(500).json({
      success: false,
      message: '獲取訂閱歷史失敗'
    });
  }
});

/**
 * 處理付款成功回調
 * POST /api/subscriptions/payment/success
 */
router.post('/payment/success', async (req: Request, res: Response) => {
  try {
    const { paymentId, gatewayTransactionId, signature } = req.body;

    if (!paymentId || !gatewayTransactionId) {
      return res.status(400).json({
        success: false,
        message: '缺少必要的付款資訊'
      });
    }

    // 驗證付款回調簽名（根據付款閘道要求）
    const isValidSignature = await PaymentService.verifyCallback(
      req.body,
      signature
    );

    if (!isValidSignature) {
      return res.status(400).json({
        success: false,
        message: '無效的付款回調'
      });
    }

    const result = await SubscriptionService.handlePaymentSuccess(
      paymentId,
      gatewayTransactionId
    );

    res.json(result);

  } catch (error: any) {
    logger.error('Failed to handle payment success', error, {
      body: req.body
    });

    res.status(500).json({
      success: false,
      message: '處理付款成功失敗'
    });
  }
});

/**
 * 處理付款失敗回調
 * POST /api/subscriptions/payment/failure
 */
router.post('/payment/failure', async (req: Request, res: Response) => {
  try {
    const { paymentId, reason, signature } = req.body;

    if (!paymentId) {
      return res.status(400).json({
        success: false,
        message: '缺少付款 ID'
      });
    }

    // 驗證付款回調簽名
    const isValidSignature = await PaymentService.verifyCallback(
      req.body,
      signature
    );

    if (!isValidSignature) {
      return res.status(400).json({
        success: false,
        message: '無效的付款回調'
      });
    }

    const result = await SubscriptionService.handlePaymentFailure(
      paymentId,
      reason
    );

    res.json(result);

  } catch (error: any) {
    logger.error('Failed to handle payment failure', error, {
      body: req.body
    });

    res.status(500).json({
      success: false,
      message: '處理付款失敗'
    });
  }
});

/**
 * 計算訂閱價格（含稅）
 * POST /api/subscriptions/calculate-price
 */
router.post('/calculate-price', async (req: Request, res: Response) => {
  try {
    const { planId, taxRate = 0 } = req.body;

    if (!planId) {
      return res.status(400).json({
        success: false,
        message: '請提供訂閱方案 ID'
      });
    }

    const { SubscriptionModel } = await import('../models/Subscription');
    const plan = await SubscriptionModel.getPlanById(planId);

    if (!plan) {
      return res.status(404).json({
        success: false,
        message: '找不到指定的訂閱方案'
      });
    }

    const pricing = await SubscriptionService.calculateSubscriptionPrice(plan, taxRate);

    res.json({
      success: true,
      data: {
        plan,
        pricing
      },
      message: '成功計算訂閱價格'
    });

  } catch (error: any) {
    logger.error('Failed to calculate subscription price', error, {
      body: req.body
    });

    res.status(500).json({
      success: false,
      message: '計算訂閱價格失敗'
    });
  }
});

/**
 * 取消訂閱
 * POST /api/subscriptions/:subscriptionId/cancel
 */
router.post('/:subscriptionId/cancel', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { subscriptionId } = req.params;
    const userId = req.user!.id;

    // 驗證訂閱是否屬於當前用戶
    const { SubscriptionModel } = await import('../models/Subscription');
    const subscription = await SubscriptionModel.getUserActiveSubscription(userId);

    if (!subscription || subscription.id !== subscriptionId) {
      return res.status(404).json({
        success: false,
        message: '找不到指定的訂閱'
      });
    }

    const updatedSubscription = await SubscriptionModel.updateSubscriptionStatus(
      subscriptionId,
      'cancelled'
    );

    if (!updatedSubscription) {
      return res.status(400).json({
        success: false,
        message: '取消訂閱失敗'
      });
    }

    logger.info('Subscription cancelled', {
      userId,
      subscriptionId
    });

    res.json({
      success: true,
      data: updatedSubscription,
      message: '訂閱已成功取消'
    });

  } catch (error: any) {
    logger.error('Failed to cancel subscription', error, {
      userId: req.user?.id,
      subscriptionId: req.params.subscriptionId
    });

    res.status(500).json({
      success: false,
      message: '取消訂閱失敗'
    });
  }
});

export default router;