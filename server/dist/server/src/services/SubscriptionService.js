"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SubscriptionService = void 0;
const database_1 = require("../config/database");
const Subscription_1 = require("../models/Subscription");
const logger_1 = require("../utils/logger");
const monitoring_1 = require("../utils/monitoring");
const errors_1 = require("../utils/errors");
class SubscriptionService {
    /**
     * 獲取所有可用的訂閱方案
     */
    static async getAvailablePlans() {
        try {
            const plans = await Subscription_1.SubscriptionModel.getActivePlans();
            logger_1.logger.info('Retrieved subscription plans', {
                planCount: plans.length,
                category: 'subscription'
            });
            return plans;
        }
        catch (error) {
            logger_1.logger.error('Failed to get subscription plans', error);
            throw error;
        }
    }
    /**
     * 創建用戶訂閱
     */
    static async createSubscription(userId, planId, paymentMethod) {
        try {
            // 檢查用戶是否已有活躍訂閱
            const existingSubscription = await Subscription_1.SubscriptionModel.getUserActiveSubscription(userId);
            if (existingSubscription) {
                throw new errors_1.ConflictError('用戶已有活躍訂閱');
            }
            // 獲取訂閱方案詳情
            const plan = await Subscription_1.SubscriptionModel.getPlanById(planId);
            if (!plan) {
                throw new errors_1.NotFoundError('訂閱方案');
            }
            // 計算訂閱期間
            const startDate = new Date();
            const endDate = new Date();
            endDate.setDate(startDate.getDate() + plan.duration);
            // 創建訂閱記錄
            const subscription = await Subscription_1.SubscriptionModel.createUserSubscription({
                userId,
                planId,
                status: 'pending',
                startDate,
                endDate,
                paymentMethod,
                autoRenew: false
            });
            // 創建付款記錄
            const payment = await Subscription_1.SubscriptionModel.createPayment({
                userId,
                subscriptionId: subscription.id,
                amount: plan.price,
                currency: plan.currency,
                status: 'pending',
                paymentMethod,
                paymentGateway: this.getPaymentGateway(paymentMethod)
            });
            // 記錄業務指標
            monitoring_1.BusinessMetrics.recordEvent('subscription_created');
            monitoring_1.BusinessMetrics.recordEvent(`subscription_plan_${plan.name.toLowerCase()}`);
            logger_1.logger.info('Subscription created', {
                userId,
                planId,
                subscriptionId: subscription.id,
                paymentId: payment.id,
                amount: plan.price,
                duration: plan.duration
            });
            return {
                success: true,
                subscription,
                payment,
                message: '訂閱已創建，請完成付款'
            };
        }
        catch (error) {
            logger_1.logger.error('Failed to create subscription', error, {
                userId,
                planId,
                paymentMethod
            });
            return {
                success: false,
                message: error?.message || '創建訂閱失敗'
            };
        }
    }
    /**
     * 處理付款成功
     */
    static async handlePaymentSuccess(paymentId, gatewayTransactionId) {
        try {
            // 更新付款狀態
            const payment = await Subscription_1.SubscriptionModel.updatePaymentStatus(paymentId, 'completed', gatewayTransactionId);
            if (!payment) {
                throw new errors_1.NotFoundError('付款記錄');
            }
            // 啟用訂閱
            const subscription = await Subscription_1.SubscriptionModel.updateSubscriptionStatus(payment.subscriptionId, 'active');
            if (!subscription) {
                throw new errors_1.NotFoundError('訂閱記錄');
            }
            // 記錄業務指標
            monitoring_1.BusinessMetrics.recordEvent('payment_completed');
            monitoring_1.BusinessMetrics.recordEvent('subscription_activated');
            logger_1.logger.info('Payment completed and subscription activated', {
                paymentId,
                subscriptionId: payment.subscriptionId,
                userId: payment.userId,
                amount: payment.amount,
                gatewayTransactionId
            });
            return {
                success: true,
                subscription,
                message: '付款成功，訂閱已啟用'
            };
        }
        catch (error) {
            logger_1.logger.error('Failed to handle payment success', error, {
                paymentId,
                gatewayTransactionId
            });
            return {
                success: false,
                message: error?.message || '處理付款失敗'
            };
        }
    }
    /**
     * 處理付款失敗
     */
    static async handlePaymentFailure(paymentId, reason) {
        try {
            // 更新付款狀態
            const payment = await Subscription_1.SubscriptionModel.updatePaymentStatus(paymentId, 'failed');
            if (!payment) {
                throw new errors_1.NotFoundError('付款記錄');
            }
            // 取消訂閱
            await Subscription_1.SubscriptionModel.updateSubscriptionStatus(payment.subscriptionId, 'cancelled');
            // 記錄業務指標
            monitoring_1.BusinessMetrics.recordEvent('payment_failed');
            logger_1.logger.warn('Payment failed and subscription cancelled', {
                paymentId,
                subscriptionId: payment.subscriptionId,
                userId: payment.userId,
                reason
            });
            return {
                success: true,
                message: '付款失敗，訂閱已取消'
            };
        }
        catch (error) {
            logger_1.logger.error('Failed to handle payment failure', error, {
                paymentId,
                reason
            });
            return {
                success: false,
                message: error?.message || '處理付款失敗'
            };
        }
    }
    /**
     * 檢查用戶訂閱狀態
     */
    static async checkUserSubscription(userId) {
        try {
            const subscription = await Subscription_1.SubscriptionModel.getUserActiveSubscription(userId);
            if (!subscription) {
                return {
                    hasValidSubscription: false
                };
            }
            const now = new Date();
            const daysRemaining = Math.ceil((subscription.endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
            return {
                hasValidSubscription: true,
                subscription,
                daysRemaining
            };
        }
        catch (error) {
            logger_1.logger.error('Failed to check user subscription', error, { userId });
            return {
                hasValidSubscription: false
            };
        }
    }
    /**
     * 獲取即將到期的訂閱（用於提醒）
     */
    static async getExpiringSubscriptions(daysBeforeExpiry = 3) {
        try {
            const subscriptions = await Subscription_1.SubscriptionModel.getExpiringSubscriptions(daysBeforeExpiry);
            logger_1.logger.info('Retrieved expiring subscriptions', {
                count: subscriptions.length,
                daysBeforeExpiry
            });
            return subscriptions;
        }
        catch (error) {
            logger_1.logger.error('Failed to get expiring subscriptions', error);
            return [];
        }
    }
    /**
     * 發送訂閱到期提醒
     */
    static async sendExpiryReminders() {
        try {
            const expiringSubscriptions = await this.getExpiringSubscriptions(3);
            for (const subscription of expiringSubscriptions) {
                // 這裡可以整合推播通知或郵件服務
                logger_1.logger.info('Subscription expiry reminder', {
                    userId: subscription.userId,
                    subscriptionId: subscription.id,
                    endDate: subscription.endDate
                });
                // 記錄提醒發送
                monitoring_1.BusinessMetrics.recordEvent('expiry_reminder_sent');
            }
        }
        catch (error) {
            logger_1.logger.error('Failed to send expiry reminders', error);
        }
    }
    /**
     * 自動處理過期訂閱
     */
    static async processExpiredSubscriptions() {
        try {
            const query = `
        UPDATE user_subscriptions 
        SET status = 'expired', updated_at = NOW()
        WHERE status = 'active' AND end_date <= NOW()
        RETURNING id, user_id
      `;
            const result = await database_1.db.query(query);
            if (result.rows.length > 0) {
                logger_1.logger.info('Processed expired subscriptions', {
                    count: result.rows.length,
                    subscriptionIds: result.rows.map((row) => row.id)
                });
                // 記錄業務指標
                monitoring_1.BusinessMetrics.recordEvent('subscriptions_expired', result.rows.length);
            }
        }
        catch (error) {
            logger_1.logger.error('Failed to process expired subscriptions', error);
        }
    }
    /**
     * 獲取付款閘道
     */
    static getPaymentGateway(paymentMethod) {
        const gatewayMap = {
            'credit_card': 'stripe',
            'paypal': 'paypal',
            'alipay': 'alipay',
            'wechat_pay': 'wechat',
            'bank_transfer': 'manual'
        };
        return gatewayMap[paymentMethod] || 'unknown';
    }
    /**
     * 計算訂閱價格（含稅）
     */
    static calculateSubscriptionPrice(plan, taxRate = 0) {
        const subtotal = plan.price;
        const tax = Math.round(subtotal * taxRate);
        const total = subtotal + tax;
        return Promise.resolve({
            subtotal,
            tax,
            total,
            currency: plan.currency
        });
    }
    /**
     * 獲取訂閱統計
     */
    static async getSubscriptionStats() {
        try {
            const statsQuery = `
        SELECT 
          COUNT(CASE WHEN us.status = 'active' THEN 1 END) as active_subscriptions,
          SUM(CASE WHEN p.status = 'completed' THEN p.amount ELSE 0 END) as total_revenue,
          sp.name as plan_name,
          COUNT(us.id) as plan_count,
          AVG(sp.duration) as avg_duration
        FROM user_subscriptions us
        JOIN subscription_plans sp ON us.plan_id = sp.id
        LEFT JOIN payments p ON us.id = p.subscription_id
        GROUP BY sp.name
      `;
            const result = await database_1.db.query(statsQuery);
            const stats = {
                totalActiveSubscriptions: 0,
                totalRevenue: 0,
                planDistribution: {},
                averageSubscriptionDuration: 0
            };
            let totalDuration = 0;
            let totalPlans = 0;
            for (const row of result.rows) {
                stats.totalActiveSubscriptions += parseInt(row.active_subscriptions) || 0;
                stats.totalRevenue += parseInt(row.total_revenue) || 0;
                stats.planDistribution[row.plan_name] = parseInt(row.plan_count) || 0;
                totalDuration += (parseFloat(row.avg_duration) || 0) * (parseInt(row.plan_count) || 0);
                totalPlans += parseInt(row.plan_count) || 0;
            }
            stats.averageSubscriptionDuration = totalPlans > 0 ? totalDuration / totalPlans : 0;
            return stats;
        }
        catch (error) {
            logger_1.logger.error('Failed to get subscription stats', error);
            return {
                totalActiveSubscriptions: 0,
                totalRevenue: 0,
                planDistribution: {},
                averageSubscriptionDuration: 0
            };
        }
    }
}
exports.SubscriptionService = SubscriptionService;
exports.default = SubscriptionService;
//# sourceMappingURL=SubscriptionService.js.map