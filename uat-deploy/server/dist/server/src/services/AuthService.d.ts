import { AuthService as IAuthService } from '../interfaces/services';
import { User, VerificationResult, AuthResult, SessionResult } from '@shared/types';
export declare class AuthService implements IAuthService {
    private whatsAppService;
    private facebookService;
    private jwtSecret;
    private jwtRefreshSecret;
    constructor();
    /**
     * 發送驗證碼到 WhatsApp
     */
    sendVerificationCode(phoneNumber: string): Promise<VerificationResult>;
    /**
     * 驗證驗證碼並登入/註冊用戶
     */
    verifyCode(phoneNumber: string, code: string): Promise<AuthResult>;
    /**
     * Facebook OAuth 驗證
     */
    authenticateWithFacebook(accessToken: string): Promise<AuthResult>;
    /**
     * 刷新 session token
     */
    refreshSession(refreshToken: string): Promise<SessionResult>;
    /**
     * 生成 JWT token
     */
    generateJWT(user: User): string;
    /**
     * 驗證 JWT token
     */
    verifyJWT(token: string): Promise<User | null>;
    /**
     * 登出用戶（清除 session）
     */
    logout(refreshToken: string): Promise<{
        success: boolean;
        message: string;
    }>;
    /**
     * 登出所有設備
     */
    logoutAllDevices(userId: string): Promise<{
        success: boolean;
        message: string;
        count: number;
    }>;
    /**
     * 獲取用戶的活躍 session 列表
     */
    getUserSessions(userId: string, currentSessionId?: string): Promise<import("./SessionService").ActiveSession[]>;
    /**
     * 檢查 WhatsApp 服務狀態
     */
    checkWhatsAppStatus(): Promise<{
        available: boolean;
        phoneNumber?: string;
        error?: string;
    }>;
}
export declare const authService: AuthService;
//# sourceMappingURL=AuthService.d.ts.map