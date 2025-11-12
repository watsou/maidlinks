const jwt = require('jsonwebtoken');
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

export class SessionService {
  private sessions: Map<string, SessionData> = new Map();
  private userSessions: Map<string, Set<string>> = new Map();
  private jwtSecret: string;
  private jwtRefreshSecret: string;
  private maxSessionsPerUser: number = 5;

  constructor() {
    this.jwtSecret = process.env.JWT_SECRET || 'your-secret-key';
    this.jwtRefreshSecret = process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-key';
    
    // 定期清理過期 session
    setInterval(() => {
      this.cleanupExpiredSessions();
    }, 60 * 60 * 1000); // 每小時清理一次
  }

  /**
   * 創建新的 session
   */
  createSession(
    user: User,
    deviceInfo?: string,
    ipAddress?: string,
    userAgent?: string
  ): {
    sessionId: string;
    refreshToken: string;
    expiresAt: Date;
  } {
    const sessionId = this.generateSessionId();
    const refreshToken = this.generateRefreshToken(user, sessionId);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7天

    const sessionData: SessionData = {
      userId: user.id,
      refreshToken,
      deviceInfo,
      ipAddress,
      userAgent,
      createdAt: new Date(),
      lastUsedAt: new Date(),
      expiresAt
    };

    // 儲存 session
    this.sessions.set(sessionId, sessionData);

    // 更新用戶 session 列表
    if (!this.userSessions.has(user.id)) {
      this.userSessions.set(user.id, new Set());
    }
    
    const userSessionSet = this.userSessions.get(user.id)!;
    userSessionSet.add(sessionId);

    // 限制每個用戶的 session 數量
    this.limitUserSessions(user.id);

    return {
      sessionId,
      refreshToken,
      expiresAt
    };
  }

  /**
   * 驗證 refresh token 並更新 session
   */
  async validateRefreshToken(refreshToken: string): Promise<{
    isValid: boolean;
    user?: User;
    sessionId?: string;
  }> {
    try {
      const decoded = jwt.verify(refreshToken, this.jwtRefreshSecret) as any;
      const sessionId = decoded.sessionId;
      
      const session = this.sessions.get(sessionId);
      
      if (!session || session.refreshToken !== refreshToken) {
        return { isValid: false };
      }

      // 檢查是否過期
      if (new Date() > session.expiresAt) {
        this.removeSession(sessionId);
        return { isValid: false };
      }

      // 更新最後使用時間
      session.lastUsedAt = new Date();

      // 這裡需要從資料庫獲取最新的用戶資訊
      // 暫時返回基本資訊，實際應用中需要查詢資料庫
      const user: User = {
        id: session.userId,
        phoneNumber: '',
        userType: 'employer',
        isVerified: true,
        createdAt: new Date(),
        lastLoginAt: new Date()
      };

      return {
        isValid: true,
        user,
        sessionId
      };
    } catch (error: any) {
      return { isValid: false };
    }
  }

  /**
   * 移除特定 session
   */
  removeSession(sessionId: string): boolean {
    const session = this.sessions.get(sessionId);
    
    if (!session) {
      return false;
    }

    // 從用戶 session 列表中移除
    const userSessionSet = this.userSessions.get(session.userId);
    if (userSessionSet) {
      userSessionSet.delete(sessionId);
      
      if (userSessionSet.size === 0) {
        this.userSessions.delete(session.userId);
      }
    }

    // 移除 session
    this.sessions.delete(sessionId);
    
    return true;
  }

  /**
   * 移除用戶的所有 session（登出所有設備）
   */
  removeAllUserSessions(userId: string): number {
    const userSessionSet = this.userSessions.get(userId);
    
    if (!userSessionSet) {
      return 0;
    }

    let removedCount = 0;
    
    for (const sessionId of userSessionSet) {
      if (this.sessions.delete(sessionId)) {
        removedCount++;
      }
    }

    this.userSessions.delete(userId);
    
    return removedCount;
  }

  /**
   * 獲取用戶的活躍 session 列表
   */
  getUserSessions(userId: string, currentSessionId?: string): ActiveSession[] {
    const userSessionSet = this.userSessions.get(userId);
    
    if (!userSessionSet) {
      return [];
    }

    const activeSessions: ActiveSession[] = [];
    
    for (const sessionId of userSessionSet) {
      const session = this.sessions.get(sessionId);
      
      if (session && new Date() <= session.expiresAt) {
        activeSessions.push({
          sessionId,
          deviceInfo: session.deviceInfo,
          ipAddress: session.ipAddress,
          createdAt: session.createdAt,
          lastUsedAt: session.lastUsedAt,
          isCurrent: sessionId === currentSessionId
        });
      }
    }

    // 按最後使用時間排序
    activeSessions.sort((a, b) => b.lastUsedAt.getTime() - a.lastUsedAt.getTime());
    
    return activeSessions;
  }

  /**
   * 生成 session ID
   */
  private generateSessionId(): string {
    return require('crypto').randomBytes(32).toString('hex');
  }

  /**
   * 生成 refresh token
   */
  private generateRefreshToken(user: User, sessionId: string): string {
    return jwt.sign(
      {
        userId: user.id,
        sessionId,
        type: 'refresh'
      },
      this.jwtRefreshSecret,
      {
        expiresIn: '7d'
      }
    );
  }

  /**
   * 限制用戶 session 數量
   */
  private limitUserSessions(userId: string): void {
    const userSessionSet = this.userSessions.get(userId);
    
    if (!userSessionSet || userSessionSet.size <= this.maxSessionsPerUser) {
      return;
    }

    // 獲取所有 session 並按創建時間排序
    const sessions = Array.from(userSessionSet)
      .map(sessionId => ({
        sessionId,
        session: this.sessions.get(sessionId)!
      }))
      .filter(item => item.session)
      .sort((a, b) => a.session.createdAt.getTime() - b.session.createdAt.getTime());

    // 移除最舊的 session
    const sessionsToRemove = sessions.slice(0, sessions.length - this.maxSessionsPerUser);
    
    for (const { sessionId } of sessionsToRemove) {
      this.removeSession(sessionId);
    }
  }

  /**
   * 清理過期的 session
   */
  private cleanupExpiredSessions(): void {
    const now = new Date();
    const expiredSessions: string[] = [];

    for (const [sessionId, session] of this.sessions) {
      if (now > session.expiresAt) {
        expiredSessions.push(sessionId);
      }
    }

    for (const sessionId of expiredSessions) {
      this.removeSession(sessionId);
    }

    if (expiredSessions.length > 0) {
      console.log(`Cleaned up ${expiredSessions.length} expired sessions`);
    }
  }

  /**
   * 獲取 session 統計
   */
  getSessionStats(): {
    totalSessions: number;
    activeUsers: number;
    averageSessionsPerUser: number;
  } {
    const totalSessions = this.sessions.size;
    const activeUsers = this.userSessions.size;
    const averageSessionsPerUser = activeUsers > 0 ? totalSessions / activeUsers : 0;

    return {
      totalSessions,
      activeUsers,
      averageSessionsPerUser: Math.round(averageSessionsPerUser * 100) / 100
    };
  }

  /**
   * 檢查 session 是否存在且有效
   */
  isSessionValid(sessionId: string): boolean {
    const session = this.sessions.get(sessionId);
    return session ? new Date() <= session.expiresAt : false;
  }

  /**
   * 更新 session 的最後使用時間
   */
  updateSessionActivity(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.lastUsedAt = new Date();
    }
  }
}

// 創建全域 session 服務實例
export const sessionService = new SessionService();