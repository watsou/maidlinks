import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/AuthService';
import { SecurityUtils } from '../utils/security';
import { User } from '@shared/types';

// 擴展 Request 介面以包含用戶資訊
declare global {
  namespace Express {
    interface Request {
      user?: User;
      token?: string;
    }
  }
}

/**
 * JWT 驗證中間件
 */
export const authenticateToken = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      res.status(401).json({
        success: false,
        message: '未提供驗證 token'
      });
      return;
    }

    // 檢查 token 是否在黑名單中
    if (SecurityUtils.isTokenBlacklisted(token)) {
      res.status(401).json({
        success: false,
        message: 'Token 已失效'
      });
      return;
    }

    // 驗證 JWT token
    const user = await authService.verifyJWT(token);
    
    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Token 無效或已過期'
      });
      return;
    }

    // 將用戶資訊和 token 附加到請求物件
    req.user = user;
    req.token = token;
    
    next();
  } catch (error: any) {
    console.error('Authentication error:', error);
    res.status(401).json({
      success: false,
      message: '驗證失敗'
    });
  }
};

/**
 * 可選的 JWT 驗證中間件（不強制要求登入）
 */
export const optionalAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      const user = await authService.verifyJWT(token);
      if (user) {
        req.user = user;
        req.token = token;
      }
    }
    
    next();
  } catch (error: any) {
    // 忽略錯誤，繼續處理請求
    next();
  }
};

/**
 * 檢查用戶類型的中間件
 */
export const requireUserType = (userType: 'employer' | 'helper') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: '需要登入'
      });
      return;
    }

    if (req.user.userType !== userType) {
      res.status(403).json({
        success: false,
        message: `此功能僅限 ${userType === 'employer' ? '僱主' : '外傭'} 使用`
      });
      return;
    }

    next();
  };
};

/**
 * 檢查用戶是否已驗證的中間件
 */
export const requireVerified = (req: Request, res: Response, next: NextFunction): void => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: '需要登入'
    });
    return;
  }

  if (!req.user.isVerified) {
    res.status(403).json({
      success: false,
      message: '帳戶尚未驗證，請先完成驗證'
    });
    return;
  }

  next();
};

/**
 * 檢查是否為資源擁有者的中間件
 */
export const requireOwnership = (userIdParam: string = 'userId') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: '需要登入'
      });
      return;
    }

    const resourceUserId = req.params[userIdParam];
    
    if (!resourceUserId || req.user.id !== resourceUserId) {
      res.status(403).json({
        success: false,
        message: '無權限存取此資源'
      });
      return;
    }

    next();
  };
};

/**
 * 速率限制中間件（基於用戶）
 */
export const createUserRateLimit = (maxRequests: number, windowMs: number) => {
  const userRequests = new Map<string, { count: number; resetTime: number }>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const userId = req.user?.id || req.ip || 'anonymous';
    const now = Date.now();
    
    const userLimit = userRequests.get(userId);
    
    if (!userLimit || now > userLimit.resetTime) {
      // 重置或初始化計數器
      userRequests.set(userId, {
        count: 1,
        resetTime: now + windowMs
      });
      next();
      return;
    }
    
    if (userLimit.count >= maxRequests) {
      res.status(429).json({
        success: false,
        message: '請求過於頻繁，請稍後再試',
        retryAfter: Math.ceil((userLimit.resetTime - now) / 1000)
      });
      return;
    }
    
    userLimit.count++;
    next();
  };
};

/**
 * 錯誤處理中間件
 */
export const authErrorHandler = (
  error: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (error.name === 'JsonWebTokenError') {
    res.status(401).json({
      success: false,
      message: 'Token 格式錯誤'
    });
    return;
  }
  
  if (error.name === 'TokenExpiredError') {
    res.status(401).json({
      success: false,
      message: 'Token 已過期'
    });
    return;
  }
  
  next(error);
};