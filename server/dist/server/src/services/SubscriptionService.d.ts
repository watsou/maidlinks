import { SubscriptionPlan, UserSubscription, Payment } from '../models/Subscription';
export declare class SubscriptionService {
    /**
     * 獲取所有可用的訂閱方案
     */
    static getAvailablePlans(): Promise<SubscriptionPlan[]>;
    /**
     * 創建用戶訂閱
     */
    static createSubscription(userId: string, planId: string, paymentMethod: string): Promise<{
        success: boolean;
        subscription?: UserSubscription;
        payment?: Payment;
        message: string;
    }>;
    /**
     * 處理付款成功
     */
    static handlePaymentSuccess(paymentId: string, gatewayTransactionId: string): Promise<{
        success: boolean;
        subscription?: UserSubscription;
        message: string;
    }>;
    /**
     * 處理付款失敗
     */
    static handlePaymentFailure(paymentId: string, reason?: string): Promise<{
        success: boolean;
        message: string;
    }>;
    /**
     * 檢查用戶訂閱狀態
     */
    static checkUserSubscription(userId: string): Promise<{
        hasValidSubscription: boolean;
        subscription?: UserSubscription;
        daysRemaining?: number;
    }>;
    /**
     * 獲取即將到期的訂閱（用於提醒）
     */
    static getExpiringSubscriptions(daysBeforeExpiry?: number): Promise<UserSubscription[]>;
    /**
     * 發送訂閱到期提醒
     */
    static sendExpiryReminders(): Promise<void>;
    /**
     * 自動處理過期訂閱
     */
    static processExpiredSubscriptions(): Promise<void>;
    /**
     * 獲取付款閘道
     */
    private static getPaymentGateway;
    /**
     * 計算訂閱價格（含稅）
     */
    static calculateSubscriptionPrice(plan: SubscriptionPlan, taxRate?: number): Promise<{
        subtotal: number;
        tax: number;
        total: number;
        currency: string;
    }>;
    /**
     * 獲取訂閱統計
     */
    static getSubscriptionStats(): Promise<{
        totalActiveSubscriptions: number;
        totalRevenue: number;
        planDistribution: Record<string, number>;
        averageSubscriptionDuration: number;
    }>;
}
export default SubscriptionService;
//# sourceMappingURL=SubscriptionService.d.ts.map