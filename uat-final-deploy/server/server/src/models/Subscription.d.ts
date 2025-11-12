export interface SubscriptionPlan {
    id: string;
    name: string;
    duration: number;
    price: number;
    currency: string;
    features: string[];
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}
export interface UserSubscription {
    id: string;
    userId: string;
    planId: string;
    status: 'active' | 'expired' | 'cancelled' | 'pending';
    startDate: Date;
    endDate: Date;
    paymentId?: string;
    paymentMethod?: string;
    autoRenew: boolean;
    createdAt: Date;
    updatedAt: Date;
}
export interface Payment {
    id: string;
    userId: string;
    subscriptionId: string;
    amount: number;
    currency: string;
    status: 'pending' | 'completed' | 'failed' | 'refunded';
    paymentMethod: string;
    paymentGateway: string;
    gatewayTransactionId?: string;
    gatewayResponse?: any;
    createdAt: Date;
    updatedAt: Date;
}
export declare class SubscriptionModel {
    /**
     * 創建訂閱方案
     */
    static createPlan(planData: Omit<SubscriptionPlan, 'id' | 'createdAt' | 'updatedAt'>): Promise<SubscriptionPlan>;
    /**
     * 獲取所有活躍的訂閱方案
     */
    static getActivePlans(): Promise<SubscriptionPlan[]>;
    /**
     * 根據 ID 獲取訂閱方案
     */
    static getPlanById(planId: string): Promise<SubscriptionPlan | null>;
    /**
     * 創建用戶訂閱
     */
    static createUserSubscription(subscriptionData: Omit<UserSubscription, 'id' | 'createdAt' | 'updatedAt'>): Promise<UserSubscription>;
    /**
     * 獲取用戶當前活躍訂閱
     */
    static getUserActiveSubscription(userId: string): Promise<UserSubscription | null>;
    /**
     * 獲取用戶所有訂閱歷史
     */
    static getUserSubscriptionHistory(userId: string): Promise<UserSubscription[]>;
    /**
     * 更新訂閱狀態
     */
    static updateSubscriptionStatus(subscriptionId: string, status: UserSubscription['status']): Promise<UserSubscription | null>;
    /**
     * 檢查用戶是否有有效訂閱
     */
    static hasValidSubscription(userId: string): Promise<boolean>;
    /**
     * 創建付款記錄
     */
    static createPayment(paymentData: Omit<Payment, 'id' | 'createdAt' | 'updatedAt'>): Promise<Payment>;
    /**
     * 更新付款狀態
     */
    static updatePaymentStatus(paymentId: string, status: Payment['status'], gatewayTransactionId?: string): Promise<Payment | null>;
    /**
     * 獲取即將到期的訂閱（用於提醒）
     */
    static getExpiringSubscriptions(daysBeforeExpiry?: number): Promise<UserSubscription[]>;
    /**
     * 映射資料庫行到 SubscriptionPlan 物件
     */
    private static mapSubscriptionPlan;
    /**
     * 映射資料庫行到 UserSubscription 物件
     */
    private static mapUserSubscription;
    /**
     * 映射資料庫行到 Payment 物件
     */
    private static mapPayment;
}
export default SubscriptionModel;
//# sourceMappingURL=Subscription.d.ts.map