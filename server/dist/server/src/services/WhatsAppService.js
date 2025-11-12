"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createWhatsAppService = exports.WhatsAppService = void 0;
const axios_1 = __importDefault(require("axios"));
class WhatsAppService {
    constructor(config) {
        this.baseUrl = 'https://graph.facebook.com/v18.0';
        this.config = config;
    }
    /**
     * 發送驗證碼到 WhatsApp
     */
    async sendVerificationCode(phoneNumber, code) {
        try {
            // 格式化電話號碼 (移除 + 號和空格)
            const formattedPhone = phoneNumber.replace(/[^\d]/g, '');
            // 使用模板訊息發送驗證碼
            const message = {
                to: formattedPhone,
                type: 'template',
                template: {
                    name: 'verification_code', // 需要在 WhatsApp Business 中預先設定的模板
                    language: {
                        code: 'zh_TW'
                    },
                    components: [
                        {
                            type: 'body',
                            parameters: [
                                {
                                    type: 'text',
                                    text: code
                                }
                            ]
                        }
                    ]
                }
            };
            const response = await axios_1.default.post(`${this.baseUrl}/${this.config.phoneNumberId}/messages`, message, {
                headers: {
                    'Authorization': `Bearer ${this.config.accessToken}`,
                    'Content-Type': 'application/json'
                }
            });
            return {
                success: true,
                messageId: response.data.messages[0].id
            };
        }
        catch (error) {
            console.error('WhatsApp API Error:', error.response?.data || error.message);
            // 如果模板訊息失敗，嘗試發送純文字訊息
            try {
                return await this.sendTextMessage(phoneNumber, `您的驗證碼是: ${code}。此驗證碼將在5分鐘後過期。`);
            }
            catch (textError) {
                return {
                    success: false,
                    error: error.response?.data?.error?.message || error.message
                };
            }
        }
    }
    /**
     * 發送純文字訊息
     */
    async sendTextMessage(phoneNumber, message) {
        try {
            const formattedPhone = phoneNumber.replace(/[^\d]/g, '');
            const textMessage = {
                to: formattedPhone,
                type: 'text',
                text: {
                    body: message
                }
            };
            const response = await axios_1.default.post(`${this.baseUrl}/${this.config.phoneNumberId}/messages`, textMessage, {
                headers: {
                    'Authorization': `Bearer ${this.config.accessToken}`,
                    'Content-Type': 'application/json'
                }
            });
            return {
                success: true,
                messageId: response.data.messages[0].id
            };
        }
        catch (error) {
            console.error('WhatsApp Text Message Error:', error.response?.data || error.message);
            return {
                success: false,
                error: error.response?.data?.error?.message || error.message
            };
        }
    }
    /**
     * 驗證 webhook 簽名
     */
    verifyWebhook(signature, payload) {
        const crypto = require('crypto');
        const expectedSignature = crypto
            .createHmac('sha256', this.config.webhookVerifyToken)
            .update(payload)
            .digest('hex');
        return signature === `sha256=${expectedSignature}`;
    }
    /**
     * 處理 webhook 事件
     */
    handleWebhook(body) {
        if (body.entry && body.entry[0] && body.entry[0].changes) {
            const change = body.entry[0].changes[0];
            if (change.field === 'messages') {
                if (change.value.messages) {
                    return {
                        type: 'message',
                        data: change.value.messages[0]
                    };
                }
                if (change.value.statuses) {
                    return {
                        type: 'status',
                        data: change.value.statuses[0]
                    };
                }
            }
        }
        return { type: 'unknown' };
    }
    /**
     * 檢查 WhatsApp Business API 連接狀態
     */
    async checkConnection() {
        try {
            const response = await axios_1.default.get(`${this.baseUrl}/${this.config.phoneNumberId}`, {
                headers: {
                    'Authorization': `Bearer ${this.config.accessToken}`
                }
            });
            return {
                success: true,
                phoneNumber: response.data.display_phone_number
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.response?.data?.error?.message || error.message
            };
        }
    }
}
exports.WhatsAppService = WhatsAppService;
// 創建 WhatsApp 服務實例
const createWhatsAppService = () => {
    const config = {
        accessToken: process.env.WHATSAPP_ACCESS_TOKEN || '',
        phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
        businessAccountId: process.env.WHATSAPP_BUSINESS_ACCOUNT_ID || '',
        webhookVerifyToken: process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || ''
    };
    // 檢查必要的環境變數
    if (!config.accessToken || !config.phoneNumberId) {
        console.warn('WhatsApp configuration missing. WhatsApp service will be disabled.');
        return null;
    }
    return new WhatsAppService(config);
};
exports.createWhatsAppService = createWhatsAppService;
//# sourceMappingURL=WhatsAppService.js.map