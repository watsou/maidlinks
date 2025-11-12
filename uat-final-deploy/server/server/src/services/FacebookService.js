"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createFacebookService = exports.FacebookService = void 0;
const axios_1 = __importDefault(require("axios"));
class FacebookService {
    constructor(config) {
        this.baseUrl = 'https://graph.facebook.com/v18.0';
        this.config = config;
    }
    /**
     * 驗證 Facebook access token
     */
    async validateAccessToken(accessToken) {
        try {
            const response = await axios_1.default.get(`${this.baseUrl}/debug_token`, {
                params: {
                    input_token: accessToken,
                    access_token: `${this.config.appId}|${this.config.appSecret}`
                }
            });
            const data = response.data.data;
            if (!data.is_valid) {
                return { isValid: false };
            }
            // 檢查 token 是否屬於我們的應用
            if (data.app_id !== this.config.appId) {
                return { isValid: false };
            }
            return {
                isValid: true,
                userId: data.user_id,
                appId: data.app_id,
                expiresAt: data.expires_at,
                scopes: data.scopes
            };
        }
        catch (error) {
            console.error('Facebook token validation error:', error.response?.data || error.message);
            return { isValid: false };
        }
    }
    /**
     * 獲取 Facebook 用戶資料
     */
    async getUserData(accessToken) {
        try {
            // 先驗證 token
            const validation = await this.validateAccessToken(accessToken);
            if (!validation.isValid) {
                return null;
            }
            // 獲取用戶資料
            const response = await axios_1.default.get(`${this.baseUrl}/me`, {
                params: {
                    access_token: accessToken,
                    fields: 'id,name,email,picture.type(large),locale,timezone'
                }
            });
            return response.data;
        }
        catch (error) {
            console.error('Facebook user data error:', error.response?.data || error.message);
            return null;
        }
    }
    /**
     * 生成 Facebook 登入 URL
     */
    generateLoginUrl(state) {
        const params = new URLSearchParams({
            client_id: this.config.appId,
            redirect_uri: this.config.redirectUri || '',
            scope: 'email,public_profile',
            response_type: 'code',
            state: state || ''
        });
        return `https://www.facebook.com/v18.0/dialog/oauth?${params.toString()}`;
    }
    /**
     * 使用授權碼交換 access token
     */
    async exchangeCodeForToken(code) {
        try {
            const response = await axios_1.default.get(`${this.baseUrl}/oauth/access_token`, {
                params: {
                    client_id: this.config.appId,
                    client_secret: this.config.appSecret,
                    redirect_uri: this.config.redirectUri,
                    code: code
                }
            });
            return {
                success: true,
                accessToken: response.data.access_token,
                tokenType: response.data.token_type,
                expiresIn: response.data.expires_in
            };
        }
        catch (error) {
            console.error('Facebook token exchange error:', error.response?.data || error.message);
            return {
                success: false,
                error: error.response?.data?.error?.message || error.message
            };
        }
    }
    /**
     * 撤銷 Facebook access token
     */
    async revokeToken(accessToken) {
        try {
            await axios_1.default.delete(`${this.baseUrl}/me/permissions`, {
                params: {
                    access_token: accessToken
                }
            });
            return { success: true };
        }
        catch (error) {
            console.error('Facebook token revoke error:', error.response?.data || error.message);
            return {
                success: false,
                error: error.response?.data?.error?.message || error.message
            };
        }
    }
    /**
     * 獲取長期 access token
     */
    async getLongLivedToken(shortLivedToken) {
        try {
            const response = await axios_1.default.get(`${this.baseUrl}/oauth/access_token`, {
                params: {
                    grant_type: 'fb_exchange_token',
                    client_id: this.config.appId,
                    client_secret: this.config.appSecret,
                    fb_exchange_token: shortLivedToken
                }
            });
            return {
                success: true,
                accessToken: response.data.access_token,
                expiresIn: response.data.expires_in
            };
        }
        catch (error) {
            console.error('Facebook long-lived token error:', error.response?.data || error.message);
            return {
                success: false,
                error: error.response?.data?.error?.message || error.message
            };
        }
    }
    /**
     * 檢查 Facebook 應用配置
     */
    async checkAppConfiguration() {
        try {
            const response = await axios_1.default.get(`${this.baseUrl}/${this.config.appId}`, {
                params: {
                    access_token: `${this.config.appId}|${this.config.appSecret}`,
                    fields: 'name,category'
                }
            });
            return {
                success: true,
                appName: response.data.name
            };
        }
        catch (error) {
            console.error('Facebook app config error:', error.response?.data || error.message);
            return {
                success: false,
                error: error.response?.data?.error?.message || error.message
            };
        }
    }
}
exports.FacebookService = FacebookService;
// 創建 Facebook 服務實例
const createFacebookService = () => {
    const config = {
        appId: process.env.FACEBOOK_APP_ID || '',
        appSecret: process.env.FACEBOOK_APP_SECRET || '',
        redirectUri: process.env.FACEBOOK_REDIRECT_URI || ''
    };
    // 檢查必要的環境變數
    if (!config.appId || !config.appSecret) {
        console.warn('Facebook configuration missing. Facebook OAuth will be disabled.');
        return null;
    }
    return new FacebookService(config);
};
exports.createFacebookService = createFacebookService;
//# sourceMappingURL=FacebookService.js.map