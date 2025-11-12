const jwt = require('jsonwebtoken');
import { VerificationCodeModel } from '../models/VerificationCode';
import { UserModel } from '../models/User';
import { WhatsAppService, createWhatsAppService } from './WhatsAppService';
import { FacebookService, createFacebookService } from './FacebookService';
import { sessionService } from './SessionService';
import { AuthService as IAuthService } from '../interfaces/services';
import { User, VerificationResult, AuthResult, SessionResult } from '@shared/types';
import { validatePhoneNumber } from '../utils/validation';

export class AuthService implements IAuthService {
  private whatsAppService: WhatsAppService | null;
  private facebookService: FacebookService | null;
  private jwtSecret: string;
  private jwtRefreshSecret: string;

  constructor() {
    this.whatsAppService = createWhatsAppService();
    this.facebookService = createFacebookService();
    this.jwtSecret = process.env.JWT_SECRET || 'your-secret-key';
    this.jwtRefreshSecret = process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-key';
  }

  /**
   * 發送驗證碼到 WhatsApp
   */
  async sendVerificationCode(phoneNumber: string): Promise<VerificationResult> {
    try {
      // 驗證電話號碼格式
      if (!validatePhoneNumber(phoneNumber)) {
        return {
          success: false,
          message: '電話號碼格式不正確'
        };
      }

      // 檢查是否可以發送新的驗證碼
      const canSend = await VerificationCodeModel.canSendNewCode(phoneNumber);
      if (!canSend.canSend) {
        let message = '無法發送驗證碼';
        if (canSend.reason === 'Too frequent requests') {
          message = `請等待 ${canSend.waitTime} 秒後再試`;
        } else if (canSend.reason === 'Daily limit exceeded') {
          message = '今日驗證碼發送次數已達上限';
        }
        
        return {
          success: false,
          message
        };
      }

      // 生成驗證碼
      const code = VerificationCodeModel.generateCode();
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5分鐘後過期

      // 儲存驗證碼到資料庫
      const verificationCode = await VerificationCodeModel.create(phoneNumber, code, expiresAt);

      // 發送 WhatsApp 訊息
      if (this.whatsAppService) {
        const result = await this.whatsAppService.sendVerificationCode(phoneNumber, code);
        
        if (result.success) {
          return {
            success: true,
            message: '驗證碼已發送到您的 WhatsApp',
            codeId: verificationCode.id
          };
        } else {
          // WhatsApp 發送失敗，但驗證碼已儲存，可以用於測試
          console.error('WhatsApp send failed:', result.error);
          return {
            success: false,
            message: 'WhatsApp 發送失敗，請稍後再試'
          };
        }
      } else {
        // 開發模式：沒有 WhatsApp 配置時，直接返回成功（用於測試）
        console.log(`Development mode: Verification code for ${phoneNumber} is ${code}`);
        return {
          success: true,
          message: '驗證碼已生成（開發模式）',
          codeId: verificationCode.id
        };
      }
    } catch (error: any) {
      console.error('Send verification code error:', error);
      return {
        success: false,
        message: '系統錯誤，請稍後再試'
      };
    }
  }

  /**
   * 驗證驗證碼並登入/註冊用戶
   */
  async verifyCode(phoneNumber: string, code: string): Promise<AuthResult> {
    try {
      // 驗證電話號碼格式
      if (!validatePhoneNumber(phoneNumber)) {
        return {
          success: false,
          message: '電話號碼格式不正確'
        };
      }

      // 驗證驗證碼
      const verification = await VerificationCodeModel.verify(phoneNumber, code);

      if (!verification.isValid) {
        let message = '驗證碼錯誤';
        if (verification.isExpired) {
          message = '驗證碼已過期，請重新發送';
        } else if (verification.maxAttemptsReached) {
          message = '驗證嘗試次數過多，請重新發送驗證碼';
        }
        
        return {
          success: false,
          message
        };
      }

      // 查找或創建用戶
      let user = await UserModel.findByPhoneNumber(phoneNumber);
      
      if (!user) {
        // 新用戶註冊 - 預設為僱主類型，可以後續修改
        user = await UserModel.create({
          phoneNumber,
          userType: 'employer', // 預設類型
          isVerified: true
        });
      } else {
        // 更新最後登入時間和驗證狀態
        const updatedUser = await UserModel.update(user.id, {
          lastLoginAt: new Date(),
          isVerified: true
        });
        if (updatedUser) {
          user = updatedUser;
        }
      }

      if (!user) {
        return {
          success: false,
          message: '用戶更新失敗'
        };
      }

      // 創建 session 並生成 tokens
      const session = sessionService.createSession(user);
      const token = this.generateJWT(user);

      return {
        success: true,
        user,
        token,
        refreshToken: session.refreshToken,
        message: '登入成功'
      };
    } catch (error: any) {
      console.error('Verify code error:', error);
      return {
        success: false,
        message: '系統錯誤，請稍後再試'
      };
    }
  }

  /**
   * Facebook OAuth 驗證
   */
  async authenticateWithFacebook(accessToken: string): Promise<AuthResult> {
    try {
      if (!this.facebookService) {
        return {
          success: false,
          message: 'Facebook 登入服務未配置'
        };
      }

      // 驗證 Facebook access token 並獲取用戶資料
      const facebookUser = await this.facebookService.getUserData(accessToken);
      
      if (!facebookUser) {
        return {
          success: false,
          message: 'Facebook token 無效或已過期'
        };
      }

      // 查找現有用戶（通過 Facebook ID）
      let user = await UserModel.findByFacebookId(facebookUser.id);
      
      if (!user) {
        // 檢查是否有相同 email 的用戶
        if (facebookUser.email) {
          const existingUser = await UserModel.findByEmail(facebookUser.email);
          if (existingUser) {
            // 將 Facebook ID 關聯到現有用戶
            const updatedUser = await UserModel.update(existingUser.id, {
              facebookId: facebookUser.id,
              isVerified: true,
              lastLoginAt: new Date()
            });
            if (updatedUser) {
              user = updatedUser;
            }
          }
        }
        
        if (!user) {
          // 創建新用戶 - Facebook 用戶預設為外傭類型
          user = await UserModel.create({
            phoneNumber: undefined, // Facebook 用戶可能沒有電話號碼
            userType: 'helper', // Facebook 登入預設為外傭
            facebookId: facebookUser.id,
            email: facebookUser.email,
            isVerified: true
          });
        }
      } else {
        // 更新最後登入時間
        const updatedUser = await UserModel.update(user.id, {
          lastLoginAt: new Date(),
          isVerified: true
        });
        if (updatedUser) {
          user = updatedUser;
        }
      }

      if (!user) {
        return {
          success: false,
          message: '用戶創建或更新失敗'
        };
      }

      // 創建 session 並生成 tokens
      const session = sessionService.createSession(user);
      const token = this.generateJWT(user);

      return {
        success: true,
        user,
        token,
        refreshToken: session.refreshToken,
        message: 'Facebook 登入成功'
      };
    } catch (error: any) {
      console.error('Facebook authentication error:', error);
      return {
        success: false,
        message: '系統錯誤，請稍後再試'
      };
    }
  }

  /**
   * 刷新 session token
   */
  async refreshSession(refreshToken: string): Promise<SessionResult> {
    try {
      const validation = await sessionService.validateRefreshToken(refreshToken);
      
      if (!validation.isValid || !validation.user) {
        return {
          success: false
        };
      }

      // 獲取最新的用戶資訊
      const user = await UserModel.findById(validation.user.id);
      
      if (!user) {
        return {
          success: false
        };
      }

      // 更新 session 活動時間
      if (validation.sessionId) {
        sessionService.updateSessionActivity(validation.sessionId);
      }

      const newToken = this.generateJWT(user);
      
      return {
        success: true,
        token: newToken,
        user
      };
    } catch (error: any) {
      return {
        success: false
      };
    }
  }

  /**
   * 生成 JWT token
   */
  generateJWT(user: User): string {
    return jwt.sign(
      {
        userId: user.id,
        phoneNumber: user.phoneNumber,
        userType: user.userType
      },
      this.jwtSecret,
      {
        expiresIn: '1h'
      }
    );
  }



  /**
   * 驗證 JWT token
   */
  async verifyJWT(token: string): Promise<User | null> {
    try {
      const decoded = jwt.verify(token, this.jwtSecret) as any;
      const user = await UserModel.findById(decoded.userId);
      return user;
    } catch (error: any) {
      return null;
    }
  }

  /**
   * 登出用戶（清除 session）
   */
  async logout(refreshToken: string): Promise<{ success: boolean; message: string }> {
    try {
      const validation = await sessionService.validateRefreshToken(refreshToken);
      
      if (validation.isValid && validation.sessionId) {
        sessionService.removeSession(validation.sessionId);
      }

      return {
        success: true,
        message: '登出成功'
      };
    } catch (error: any) {
      return {
        success: true,
        message: '登出成功'
      };
    }
  }

  /**
   * 登出所有設備
   */
  async logoutAllDevices(userId: string): Promise<{ success: boolean; message: string; count: number }> {
    try {
      const count = sessionService.removeAllUserSessions(userId);
      
      return {
        success: true,
        message: '已登出所有設備',
        count
      };
    } catch (error: any) {
      return {
        success: false,
        message: '登出失敗',
        count: 0
      };
    }
  }

  /**
   * 獲取用戶的活躍 session 列表
   */
  async getUserSessions(userId: string, currentSessionId?: string) {
    return sessionService.getUserSessions(userId, currentSessionId);
  }

  /**
   * 檢查 WhatsApp 服務狀態
   */
  async checkWhatsAppStatus(): Promise<{
    available: boolean;
    phoneNumber?: string;
    error?: string;
  }> {
    if (!this.whatsAppService) {
      return {
        available: false,
        error: 'WhatsApp service not configured'
      };
    }

    const status = await this.whatsAppService.checkConnection();
    return {
      available: status.success,
      phoneNumber: status.phoneNumber,
      error: status.error
    };
  }
}

// 創建服務實例
export const authService = new AuthService();