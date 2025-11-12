export interface FacebookConfig {
    appId: string;
    appSecret: string;
    redirectUri?: string;
}
export interface FacebookUserData {
    id: string;
    name: string;
    email?: string;
    picture?: {
        data: {
            url: string;
        };
    };
    locale?: string;
    timezone?: number;
}
export interface FacebookTokenValidation {
    isValid: boolean;
    userId?: string;
    appId?: string;
    expiresAt?: number;
    scopes?: string[];
}
export declare class FacebookService {
    private config;
    private baseUrl;
    constructor(config: FacebookConfig);
    /**
     * 驗證 Facebook access token
     */
    validateAccessToken(accessToken: string): Promise<FacebookTokenValidation>;
    /**
     * 獲取 Facebook 用戶資料
     */
    getUserData(accessToken: string): Promise<FacebookUserData | null>;
    /**
     * 生成 Facebook 登入 URL
     */
    generateLoginUrl(state?: string): string;
    /**
     * 使用授權碼交換 access token
     */
    exchangeCodeForToken(code: string): Promise<{
        success: boolean;
        accessToken?: string;
        tokenType?: string;
        expiresIn?: number;
        error?: string;
    }>;
    /**
     * 撤銷 Facebook access token
     */
    revokeToken(accessToken: string): Promise<{
        success: boolean;
        error?: string;
    }>;
    /**
     * 獲取長期 access token
     */
    getLongLivedToken(shortLivedToken: string): Promise<{
        success: boolean;
        accessToken?: string;
        expiresIn?: number;
        error?: string;
    }>;
    /**
     * 檢查 Facebook 應用配置
     */
    checkAppConfiguration(): Promise<{
        success: boolean;
        appName?: string;
        error?: string;
    }>;
}
export declare const createFacebookService: () => FacebookService | null;
//# sourceMappingURL=FacebookService.d.ts.map