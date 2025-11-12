import { Payment } from '../models/Subscription';
export interface PaymentSession {
    sessionId: string;
    paymentUrl?: string;
    qrCode?: string;
    expiresAt: Date;
    instructions?: string;
}
export declare class PaymentService {
    /**
     * 創建付款會話
     */
    static createPaymentSession(payment: Payment, paymentMethod: string): Promise<PaymentSession>;
    /**
     * 驗證付款回調簽名
     */
    static verifyCallback(callbackData: any, signature: string): Promise<boolean>;
    /**
     * 創建 Stripe 付款會話
     */
    private static createStripeSession;
    /**
     * 創建 PayPal 付款會話
     */
    private static createPayPalSession;
    /**
     * 創建支付寶付款會話
     */
    private static createAlipaySession;
    /**
     * 創建微信支付會話
     */
    private static createWeChatPaySession;
    /**
     * 創建銀行轉帳會話
     */
    private static createBankTransferSession;
    /**
     * 生成回調簽名
     */
    private static generateCallbackSignature;
    /**
     * 處理付款狀態更新
     */
    static handlePaymentStatusUpdate(paymentId: string, status: Payment['status'], gatewayData?: any): Promise<void>;
    /**
     * 獲取支援的付款方式
     */
    static getSupportedPaymentMethods(): Array<{
        id: string;
        name: string;
        description: string;
        enabled: boolean;
    }>;
    /**
     * 計算手續費
     */
    static calculateProcessingFee(amount: number, paymentMethod: string): number;
    /**
     * 退款處理
     */
    static processRefund(paymentId: string, amount?: number, reason?: string): Promise<{
        success: boolean;
        refundId?: string;
        message: string;
    }>;
}
export default PaymentService;
//# sourceMappingURL=PaymentService.d.ts.map