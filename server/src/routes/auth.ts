import { Router, Request, Response } from 'express';
import { authService } from '../services/AuthService';
import { authenticateToken, createUserRateLimit } from '../middleware/auth';
import { validatePhoneNumber } from '../utils/validation';
import { asyncHandler } from '../utils/errors';
import { logger } from '../utils/logger';
import { systemMonitor, BusinessMetrics } from '../utils/monitoring';
import { getUserFriendlyMessage, getSuccessMessage } from '../utils/userMessages';

const router = Router();

// 速率限制：每分鐘最多 5 次驗證碼請求
const verificationRateLimit = createUserRateLimit(5, 60 * 1000);

// 速率限制：每分鐘最多 10 次登入嘗試
const loginRateLimit = createUserRateLimit(10, 60 * 1000);

/**
 * 發送 WhatsApp 驗證碼
 */
router.post('/send-verification', verificationRateLimit, asyncHandler(async (req: Request, res: Response) => {
  const { phoneNumber } = req.body;

  if (!phoneNumber) {
    return res.status(400).json({
      success: false,
      message: getUserFriendlyMessage('REQUIRED_FIELD_MISSING'),
      errorCode: 'REQUIRED_FIELD_MISSING'
    });
  }

  if (!validatePhoneNumber(phoneNumber)) {
    return res.status(400).json({
      success: false,
      message: getUserFriendlyMessage('PHONE_NUMBER_INVALID'),
      errorCode: 'PHONE_NUMBER_INVALID'
    });
  }

  logger.userAction('anonymous', 'verification_code_request', { phoneNumber });
  
  const result = await authService.sendVerificationCode(phoneNumber);
  
  if (result.success) {
    logger.info('Verification code sent successfully', { phoneNumber });
    systemMonitor.recordRequest(true, 0);
  }
  
  res.json({
    ...result,
    message: result.success ? 
      getSuccessMessage('VERIFICATION_CODE_SENT') : 
      getUserFriendlyMessage('WHATSAPP_SERVICE_UNAVAILABLE')
  });
}));

/**
 * 驗證碼登入/註冊
 */
router.post('/verify-code', loginRateLimit, asyncHandler(async (req: Request, res: Response) => {
  const { phoneNumber, code } = req.body;

  if (!phoneNumber || !code) {
    return res.status(400).json({
      success: false,
      message: getUserFriendlyMessage('REQUIRED_FIELD_MISSING'),
      errorCode: 'REQUIRED_FIELD_MISSING'
    });
  }

  if (!validatePhoneNumber(phoneNumber)) {
    return res.status(400).json({
      success: false,
      message: getUserFriendlyMessage('PHONE_NUMBER_INVALID'),
      errorCode: 'PHONE_NUMBER_INVALID'
    });
  }

  if (!/^\d{6}$/.test(code)) {
    return res.status(400).json({
      success: false,
      message: getUserFriendlyMessage('VERIFICATION_CODE_INVALID'),
      errorCode: 'VERIFICATION_CODE_INVALID'
    });
  }

  logger.userAction('anonymous', 'login_attempt', { phoneNumber });
  systemMonitor.recordUserActivity('login_attempt');

  const result = await authService.verifyCode(phoneNumber, code);
  
  if (result.success) {
    logger.userAction(result.user?.id || 'unknown', 'login_success', { phoneNumber });
    systemMonitor.recordUserActivity('login_success');
    BusinessMetrics.recordSuccessfulLogin((result.user?.userType || 'employer') as 'employer' | 'helper');
    
    if ((result as any).isNewUser) {
      BusinessMetrics.recordUserRegistration((result.user?.userType || 'employer') as 'employer' | 'helper');
    }
  }
  
  res.json({
    ...result,
    message: result.success ? 
      getSuccessMessage((result as any).isNewUser ? 'REGISTRATION_SUCCESS' : 'LOGIN_SUCCESS') : 
      getUserFriendlyMessage((result as any).errorCode || 'VERIFICATION_CODE_INVALID')
  });
}));

/**
 * Facebook OAuth 登入
 */
router.post('/facebook', loginRateLimit, async (req: Request, res: Response) => {
  try {
    const { accessToken } = req.body;

    if (!accessToken) {
      return res.status(400).json({
        success: false,
        message: '請提供 Facebook access token'
      });
    }

    const result = await authService.authenticateWithFacebook(accessToken);
    
    res.json(result);
  } catch (error: any) {
    console.error('Facebook auth error:', error);
    res.status(500).json({
      success: false,
      message: '系統錯誤，請稍後再試'
    });
  }
});

/**
 * 刷新 access token
 */
router.post('/refresh', async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: '請提供 refresh token'
      });
    }

    const result = await authService.refreshSession(refreshToken);
    
    if (!result.success) {
      return res.status(401).json(result);
    }

    res.json(result);
  } catch (error: any) {
    console.error('Refresh token error:', error);
    res.status(500).json({
      success: false,
      message: '系統錯誤，請稍後再試'
    });
  }
});

/**
 * 登出
 */
router.post('/logout', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: '請提供 refresh token'
      });
    }

    const result = await authService.logout(refreshToken);
    
    res.json(result);
  } catch (error: any) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: '系統錯誤，請稍後再試'
    });
  }
});

/**
 * 登出所有設備
 */
router.post('/logout-all', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    
    const result = await authService.logoutAllDevices(userId);
    
    res.json(result);
  } catch (error: any) {
    console.error('Logout all error:', error);
    res.status(500).json({
      success: false,
      message: '系統錯誤，請稍後再試'
    });
  }
});

/**
 * 獲取當前用戶資訊
 */
router.get('/me', authenticateToken, async (req: Request, res: Response) => {
  try {
    res.json({
      success: true,
      user: req.user
    });
  } catch (error: any) {
    console.error('Get user info error:', error);
    res.status(500).json({
      success: false,
      message: '系統錯誤，請稍後再試'
    });
  }
});

/**
 * 獲取用戶的活躍 session 列表
 */
router.get('/sessions', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    const sessions = await authService.getUserSessions(userId);
    
    res.json({
      success: true,
      sessions
    });
  } catch (error: any) {
    console.error('Get sessions error:', error);
    res.status(500).json({
      success: false,
      message: '系統錯誤，請稍後再試'
    });
  }
});

/**
 * 檢查 WhatsApp 服務狀態
 */
router.get('/whatsapp-status', async (req: Request, res: Response) => {
  try {
    const status = await authService.checkWhatsAppStatus();
    
    res.json({
      success: true,
      whatsapp: status
    });
  } catch (error: any) {
    console.error('WhatsApp status error:', error);
    res.status(500).json({
      success: false,
      message: '系統錯誤，請稍後再試'
    });
  }
});

export default router;