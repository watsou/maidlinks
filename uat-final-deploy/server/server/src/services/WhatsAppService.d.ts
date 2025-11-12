export interface WhatsAppConfig {
    accessToken: string;
    phoneNumberId: string;
    businessAccountId: string;
    webhookVerifyToken: string;
}
export interface WhatsAppMessage {
    to: string;
    type: 'template' | 'text';
    template?: {
        name: string;
        language: {
            code: string;
        };
        components: Array<{
            type: string;
            parameters: Array<{
                type: string;
                text: string;
            }>;
        }>;
    };
    text?: {
        body: string;
    };
}
export declare class WhatsAppService {
    private config;
    private baseUrl;
    constructor(config: WhatsAppConfig);
    /**
     * 發送驗證碼到 WhatsApp
     */
    sendVerificationCode(phoneNumber: string, code: string): Promise<{
        success: boolean;
        messageId?: string;
        error?: string;
    }>;
    /**
     * 發送純文字訊息
     */
    sendTextMessage(phoneNumber: string, message: string): Promise<{
        success: boolean;
        messageId?: string;
        error?: string;
    }>;
    /**
     * 驗證 webhook 簽名
     */
    verifyWebhook(signature: string, payload: string): boolean;
    /**
     * 處理 webhook 事件
     */
    handleWebhook(body: any): {
        type: 'message' | 'status' | 'unknown';
        data?: any;
    };
    /**
     * 檢查 WhatsApp Business API 連接狀態
     */
    checkConnection(): Promise<{
        success: boolean;
        phoneNumber?: string;
        error?: string;
    }>;
}
export declare const createWhatsAppService: () => WhatsAppService | null;
//# sourceMappingURL=WhatsAppService.d.ts.map