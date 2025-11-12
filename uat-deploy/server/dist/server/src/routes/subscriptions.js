"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const SubscriptionService_1 = require("../services/SubscriptionService");
const PaymentService_1 = require("../services/PaymentService");
const auth_1 = require("../middleware/auth");
const logger_1 = require("../utils/logger");
const errors_1 = require("../utils/errors");
const router = express_1.default.Router();
/**
 * 獲取所有可用的訂閱方案
 * GET /api/subscriptions/plans
 */
router.get('/plans', async (req, res) => {
    try {
        const plans = await SubscriptionService_1.SubscriptionService.getAvailablePlans();
        res.json({
            success: true,
            data: plans,
            message: '成功獲取訂閱方案'
        });
    }
    catch (error) {
        logger_1.logger.error('Failed to get subscription plans', error);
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
router.post('/', auth_1.authenticateToken, async (req, res) => {
    try {
        const { planId, paymentMethod } = req.body;
        const userId = req.user.id;
        if (!planId || !paymentMethod) {
            return res.status(400).json({
                success: false,
                message: '請提供訂閱方案和付款方式'
            });
        }
        const result = await SubscriptionService_1.SubscriptionService.createSubscription(userId, planId, paymentMethod);
        if (!result.success) {
            return res.status(400).json(result);
        }
        // 如果需要處理付款，創建付款會話
        if (result.payment) {
            const paymentSession = await PaymentService_1.PaymentService.createPaymentSession(result.payment, paymentMethod);
            res.json({
                success: true,
                data: {
                    subscription: result.subscription,
                    payment: result.payment,
                    paymentSession
                },
                message: result.message
            });
        }
        else {
            res.json(result);
        }
    }
    catch (error) {
        logger_1.logger.error('Failed to create subscription', error, {
            userId: req.user?.id,
            body: req.body
        });
        if (error instanceof errors_1.ValidationError) {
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
router.get('/status', auth_1.authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const subscriptionStatus = await SubscriptionService_1.SubscriptionService.checkUserSubscription(userId);
        res.json({
            success: true,
            data: subscriptionStatus,
            message: '成功獲取訂閱狀態'
        });
    }
    catch (error) {
        logger_1.logger.error('Failed to get subscription status', error, {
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
router.get('/history', auth_1.authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { SubscriptionModel } = await Promise.resolve().then(() => __importStar(require('../models/Subscription')));
        const subscriptions = await SubscriptionModel.getUserSubscriptionHistory(userId);
        res.json({
            success: true,
            data: subscriptions,
            message: '成功獲取訂閱歷史'
        });
    }
    catch (error) {
        logger_1.logger.error('Failed to get subscription history', error, {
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
router.post('/payment/success', async (req, res) => {
    try {
        const { paymentId, gatewayTransactionId, signature } = req.body;
        if (!paymentId || !gatewayTransactionId) {
            return res.status(400).json({
                success: false,
                message: '缺少必要的付款資訊'
            });
        }
        // 驗證付款回調簽名（根據付款閘道要求）
        const isValidSignature = await PaymentService_1.PaymentService.verifyCallback(req.body, signature);
        if (!isValidSignature) {
            return res.status(400).json({
                success: false,
                message: '無效的付款回調'
            });
        }
        const result = await SubscriptionService_1.SubscriptionService.handlePaymentSuccess(paymentId, gatewayTransactionId);
        res.json(result);
    }
    catch (error) {
        logger_1.logger.error('Failed to handle payment success', error, {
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
router.post('/payment/failure', async (req, res) => {
    try {
        const { paymentId, reason, signature } = req.body;
        if (!paymentId) {
            return res.status(400).json({
                success: false,
                message: '缺少付款 ID'
            });
        }
        // 驗證付款回調簽名
        const isValidSignature = await PaymentService_1.PaymentService.verifyCallback(req.body, signature);
        if (!isValidSignature) {
            return res.status(400).json({
                success: false,
                message: '無效的付款回調'
            });
        }
        const result = await SubscriptionService_1.SubscriptionService.handlePaymentFailure(paymentId, reason);
        res.json(result);
    }
    catch (error) {
        logger_1.logger.error('Failed to handle payment failure', error, {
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
router.post('/calculate-price', async (req, res) => {
    try {
        const { planId, taxRate = 0 } = req.body;
        if (!planId) {
            return res.status(400).json({
                success: false,
                message: '請提供訂閱方案 ID'
            });
        }
        const { SubscriptionModel } = await Promise.resolve().then(() => __importStar(require('../models/Subscription')));
        const plan = await SubscriptionModel.getPlanById(planId);
        if (!plan) {
            return res.status(404).json({
                success: false,
                message: '找不到指定的訂閱方案'
            });
        }
        const pricing = await SubscriptionService_1.SubscriptionService.calculateSubscriptionPrice(plan, taxRate);
        res.json({
            success: true,
            data: {
                plan,
                pricing
            },
            message: '成功計算訂閱價格'
        });
    }
    catch (error) {
        logger_1.logger.error('Failed to calculate subscription price', error, {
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
router.post('/:subscriptionId/cancel', auth_1.authenticateToken, async (req, res) => {
    try {
        const { subscriptionId } = req.params;
        const userId = req.user.id;
        // 驗證訂閱是否屬於當前用戶
        const { SubscriptionModel } = await Promise.resolve().then(() => __importStar(require('../models/Subscription')));
        const subscription = await SubscriptionModel.getUserActiveSubscription(userId);
        if (!subscription || subscription.id !== subscriptionId) {
            return res.status(404).json({
                success: false,
                message: '找不到指定的訂閱'
            });
        }
        const updatedSubscription = await SubscriptionModel.updateSubscriptionStatus(subscriptionId, 'cancelled');
        if (!updatedSubscription) {
            return res.status(400).json({
                success: false,
                message: '取消訂閱失敗'
            });
        }
        logger_1.logger.info('Subscription cancelled', {
            userId,
            subscriptionId
        });
        res.json({
            success: true,
            data: updatedSubscription,
            message: '訂閱已成功取消'
        });
    }
    catch (error) {
        logger_1.logger.error('Failed to cancel subscription', error, {
            userId: req.user?.id,
            subscriptionId: req.params.subscriptionId
        });
        res.status(500).json({
            success: false,
            message: '取消訂閱失敗'
        });
    }
});
exports.default = router;
//# sourceMappingURL=subscriptions.js.map