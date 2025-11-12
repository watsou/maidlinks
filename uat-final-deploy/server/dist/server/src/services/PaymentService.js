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
exports.PaymentService = void 0;
const logger_1 = require("../utils/logger");
const monitoring_1 = require("../utils/monitoring");
const crypto_1 = __importDefault(require("crypto"));
class PaymentService {
    /**
     * 創建付款會話
     */
    static async createPaymentSession(payment, paymentMethod) {
        try {
            const sessionId = crypto_1.default.randomUUID();
            const expiresAt = new Date();
            expiresAt.setMinutes(expiresAt.getMinutes() + 30); // 30分鐘過期
            let paymentSession = {
                sessionId,
                expiresAt
            };
            switch (paymentMethod) {
                case 'credit_card':
                    paymentSession = await this.createStripeSession(payment, sessionId, expiresAt);
                    break;
                case 'paypal':
                    paymentSession = await this.createPayPalSession(payment, sessionId, expiresAt);
                    break;
                case 'alipay':
                    paymentSession = await this.createAlipaySession(payment, sessionId, expiresAt);
                    break;
                case 'wechat_pay':
                    paymentSession = await this.createWeChatPaySession(payment, sessionId, expiresAt);
                    break;
                case 'bank_transfer':
                    paymentSession = await this.createBankTransferSession(payment, sessionId, expiresAt);
                    break;
                default:
                    throw new Error(`不支援的付款方式: ${paymentMethod}`);
            }
            logger_1.logger.info('Payment session created', {
                paymentId: payment.id,
                sessionId,
                paymentMethod,
                amount: payment.amount
            });
            monitoring_1.BusinessMetrics.recordEvent('payment_session_created');
            monitoring_1.BusinessMetrics.recordEvent(`payment_method_${paymentMethod}`);
            return paymentSession;
        }
        catch (error) {
            logger_1.logger.error('Failed to create payment session', error, {
                paymentId: payment.id,
                paymentMethod
            });
            throw error;
        }
    }
    /**
     * 驗證付款回調簽名
     */
    static async verifyCallback(callbackData, signature) {
        try {
            // 這裡應該根據不同的付款閘道實作相應的簽名驗證邏輯
            // 目前為示例實作
            const expectedSignature = this.generateCallbackSignature(callbackData);
            return signature === expectedSignature;
        }
        catch (error) {
            logger_1.logger.error('Failed to verify callback signature', error);
            return false;
        }
    }
    /**
     * 創建 Stripe 付款會話
     */
    static async createStripeSession(payment, sessionId, expiresAt) {
        // 這裡應該整合 Stripe API
        // 目前為示例實作
        return {
            sessionId,
            paymentUrl: `https://checkout.stripe.com/pay/${sessionId}`,
            expiresAt,
            instructions: '請點擊連結完成信用卡付款'
        };
    }
    /**
     * 創建 PayPal 付款會話
     */
    static async createPayPalSession(payment, sessionId, expiresAt) {
        // 這裡應該整合 PayPal API
        return {
            sessionId,
            paymentUrl: `https://www.paypal.com/checkoutnow?token=${sessionId}`,
            expiresAt,
            instructions: '請點擊連結使用 PayPal 完成付款'
        };
    }
    /**
     * 創建支付寶付款會話
     */
    static async createAlipaySession(payment, sessionId, expiresAt) {
        // 這裡應該整合支付寶 API
        return {
            sessionId,
            qrCode: `data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==`,
            expiresAt,
            instructions: '請使用支付寶掃描 QR Code 完成付款'
        };
    }
    /**
     * 創建微信支付會話
     */
    static async createWeChatPaySession(payment, sessionId, expiresAt) {
        // 這裡應該整合微信支付 API
        return {
            sessionId,
            qrCode: `data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==`,
            expiresAt,
            instructions: '請使用微信掃描 QR Code 完成付款'
        };
    }
    /**
     * 創建銀行轉帳會話
     */
    static async createBankTransferSession(payment, sessionId, expiresAt) {
        return {
            sessionId,
            expiresAt,
            instructions: `
        請轉帳至以下銀行帳戶：
        銀行：香港上海滙豐銀行
        帳戶名稱：MaidLinks Limited
        帳戶號碼：123-456789-001
        金額：HK$${(payment.amount / 100).toFixed(2)}
        備註：${payment.id}
        
        轉帳後請聯繫客服確認付款。
      `
        };
    }
    /**
     * 生成回調簽名
     */
    static generateCallbackSignature(data) {
        // 這裡應該根據付款閘道的要求生成簽名
        // 目前為示例實作
        const secret = process.env.PAYMENT_WEBHOOK_SECRET || 'default-secret';
        const payload = JSON.stringify(data);
        return crypto_1.default
            .createHmac('sha256', secret)
            .update(payload)
            .digest('hex');
    }
    /**
     * 處理付款狀態更新
     */
    static async handlePaymentStatusUpdate(paymentId, status, gatewayData) {
        try {
            const { SubscriptionModel } = await Promise.resolve().then(() => __importStar(require('../models/Subscription')));
            await SubscriptionModel.updatePaymentStatus(paymentId, status, gatewayData?.transactionId);
            logger_1.logger.info('Payment status updated', {
                paymentId,
                status,
                gatewayData
            });
            monitoring_1.BusinessMetrics.recordEvent(`payment_${status}`);
        }
        catch (error) {
            logger_1.logger.error('Failed to update payment status', error, {
                paymentId,
                status
            });
            throw error;
        }
    }
    /**
     * 獲取支援的付款方式
     */
    static getSupportedPaymentMethods() {
        return [
            {
                id: 'credit_card',
                name: '信用卡',
                description: 'Visa, MasterCard, American Express',
                enabled: true
            },
            {
                id: 'paypal',
                name: 'PayPal',
                description: '使用 PayPal 帳戶付款',
                enabled: true
            },
            {
                id: 'alipay',
                name: '支付寶',
                description: '使用支付寶掃碼付款',
                enabled: true
            },
            {
                id: 'wechat_pay',
                name: '微信支付',
                description: '使用微信掃碼付款',
                enabled: true
            },
            {
                id: 'bank_transfer',
                name: '銀行轉帳',
                description: '直接銀行轉帳',
                enabled: true
            }
        ];
    }
    /**
     * 計算手續費
     */
    static calculateProcessingFee(amount, paymentMethod) {
        const feeRates = {
            'credit_card': 0.029, // 2.9%
            'paypal': 0.034, // 3.4%
            'alipay': 0.025, // 2.5%
            'wechat_pay': 0.025, // 2.5%
            'bank_transfer': 0.01 // 1%
        };
        const rate = feeRates[paymentMethod] || 0.03;
        return Math.round(amount * rate);
    }
    /**
     * 退款處理
     */
    static async processRefund(paymentId, amount, reason) {
        try {
            const { SubscriptionModel } = await Promise.resolve().then(() => __importStar(require('../models/Subscription')));
            // 這裡應該調用相應付款閘道的退款 API
            // 目前為示例實作
            const refundId = crypto_1.default.randomUUID();
            await SubscriptionModel.updatePaymentStatus(paymentId, 'refunded');
            logger_1.logger.info('Refund processed', {
                paymentId,
                refundId,
                amount,
                reason
            });
            monitoring_1.BusinessMetrics.recordEvent('payment_refunded');
            return {
                success: true,
                refundId,
                message: '退款處理成功'
            };
        }
        catch (error) {
            logger_1.logger.error('Failed to process refund', error, {
                paymentId,
                amount,
                reason
            });
            return {
                success: false,
                message: '退款處理失敗'
            };
        }
    }
}
exports.PaymentService = PaymentService;
exports.default = PaymentService;
//# sourceMappingURL=PaymentService.js.map