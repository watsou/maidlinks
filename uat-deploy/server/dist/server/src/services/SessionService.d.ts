import { User } from '@shared/types';
export interface SessionData {
    userId: string;
    refreshToken: string;
    deviceInfo?: string;
    ipAddress?: string;
    userAgent?: string;
    createdAt: Date;
    lastUsedAt: Date;
    expiresAt: Date;
}
export interface ActiveSession {
    sessionId: string;
    deviceInfo?: string;
    ipAddress?: string;
    createdAt: Date;
    lastUsedAt: Date;
    isCurrent: boolean;
}
export declare class SessionService {
    private sessions;
    private userSessions;
    private jwtSecret;
    private jwtRefreshSecret;
    private maxSessionsPerUser;
    constructor();
    /**
     * 創建新的 session
     */
    createSession(user: User, deviceInfo?: string, ipAddress?: string, userAgent?: string): {
        sessionId: string;
        refreshToken: string;
        expiresAt: Date;
    };
    /**
     * 驗證 refresh token 並更新 session
     */
    validateRefreshToken(refreshToken: string): Promise<{
        isValid: boolean;
        user?: User;
        sessionId?: string;
    }>;
    /**
     * 移除特定 session
     */
    removeSession(sessionId: string): boolean;
    /**
     * 移除用戶的所有 session（登出所有設備）
     */
    removeAllUserSessions(userId: string): number;
    /**
     * 獲取用戶的活躍 session 列表
     */
    getUserSessions(userId: string, currentSessionId?: string): ActiveSession[];
    /**
     * 生成 session ID
     */
    private generateSessionId;
    /**
     * 生成 refresh token
     */
    private generateRefreshToken;
    /**
     * 限制用戶 session 數量
     */
    private limitUserSessions;
    /**
     * 清理過期的 session
     */
    private cleanupExpiredSessions;
    /**
     * 獲取 session 統計
     */
    getSessionStats(): {
        totalSessions: number;
        activeUsers: number;
        averageSessionsPerUser: number;
    };
    /**
     * 檢查 session 是否存在且有效
     */
    isSessionValid(sessionId: string): boolean;
    /**
     * 更新 session 的最後使用時間
     */
    updateSessionActivity(sessionId: string): void;
}
export declare const sessionService: SessionService;
//# sourceMappingURL=SessionService.d.ts.map