import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import slowDown from 'express-slow-down';
import { logger } from '../utils/logger';
import { SecurityUtils } from '../utils/security';
import { RateLimitError, AuthenticationError } from '../utils/errors';

// IP 白名單（可配置）
const IP_WHITELIST = process.env.IP_WHITELIST?.split(',') || [];

// 可疑活動檢測
interface SuspiciousActivity {
  ip: string;
  userId?: string;
  activity: string;
  timestamp: number;
  severity: 'low' | 'medium' | 'high';
}

class SecurityMonitor {
  private static suspiciousActivities: SuspiciousActivity[] = [];
  private static blockedIPs = new Set<string>();
  private static failedAttempts = new Map<string, { count: number; lastAttempt: number }>();

  // 記錄可疑活動
  public static recordSuspiciousActivity(
    req: Request,
    activity: string,
    severity: 'low' | 'medium' | 'high' = 'medium'
  ): void {
    const suspiciousActivity: SuspiciousActivity = {
      ip: req.ip || 'unknown',
      userId: req.user?.id,
      activity,
      timestamp: Date.now(),
      severity
    };

    this.suspiciousActivities.push(suspiciousActivity);

    // 記錄安全日誌
    logger.security('Suspicious Activity Detected', {
      ...suspiciousActivity,
      userAgent: req.get('User-Agent'),
      url: req.url,
      method: req.method
    });

    // 清理舊記錄（保留最近 24 小時）
    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
    this.suspiciousActivities = this.suspiciousActivities.filter(
      activity => activity.timestamp > oneDayAgo
    );

    // 檢查是否需要封鎖 IP
    this.checkForBlocking(req.ip || 'unknown');
  }

  // 檢查是否需要封鎖 IP
  private static checkForBlocking(ip: string): void {
    const recentActivities = this.suspiciousActivities.filter(
      activity => activity.ip === ip && 
      activity.timestamp > Date.now() - 60 * 60 * 1000 // 最近 1 小時
    );

    const highSeverityCount = recentActivities.filter(a => a.severity === 'high').length;
    const mediumSeverityCount = recentActivities.filter(a => a.severity === 'medium').length;

    // 封鎖條件：1小時內超過3次高危活動或10次中危活動
    if (highSeverityCount >= 3 || mediumSeverityCount >= 10) {
      this.blockedIPs.add(ip);
      
      logger.security('IP Blocked Due to Suspicious Activity', {
        ip,
        highSeverityCount,
        mediumSeverityCount,
        totalActivities: recentActivities.length
      });

      // 24小時後自動解封
      setTimeout(() => {
        this.blockedIPs.delete(ip);
        logger.security('IP Automatically Unblocked', { ip });
      }, 24 * 60 * 60 * 1000);
    }
  }

  // 檢查 IP 是否被封鎖
  public static isIPBlocked(ip: string): boolean {
    return this.blockedIPs.has(ip);
  }

  // 記錄失敗嘗試
  public static recordFailedAttempt(identifier: string): void {
    const current = this.failedAttempts.get(identifier) || { count: 0, lastAttempt: 0 };
    current.count++;
    current.lastAttempt = Date.now();
    this.failedAttempts.set(identifier, current);

    // 清理舊記錄
    setTimeout(() => {
      const attempt = this.failedAttempts.get(identifier);
      if (attempt && Date.now() - attempt.lastAttempt > 60 * 60 * 1000) {
        this.failedAttempts.delete(identifier);
      }
    }, 60 * 60 * 1000);
  }

  // 獲取失敗嘗試次數
  public static getFailedAttempts(identifier: string): number {
    const attempt = this.failedAttempts.get(identifier);
    if (!attempt || Date.now() - attempt.lastAttempt > 60 * 60 * 1000) {
      return 0;
    }
    return attempt.count;
  }

  // 獲取安全統計
  public static getSecurityStats(): {
    blockedIPs: number;
    suspiciousActivities: number;
    failedAttempts: number;
  } {
    return {
      blockedIPs: this.blockedIPs.size,
      suspiciousActivities: this.suspiciousActivities.length,
      failedAttempts: this.failedAttempts.size
    };
  }
}

// IP 封鎖檢查中間件
export const ipBlockingMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const clientIP = req.ip || 'unknown';

  // 檢查 IP 白名單
  if (IP_WHITELIST.includes(clientIP)) {
    return next();
  }

  // 檢查 IP 是否被封鎖
  if (SecurityMonitor.isIPBlocked(clientIP)) {
    logger.security('Blocked IP Access Attempt', {
      ip: clientIP,
      url: req.url,
      userAgent: req.get('User-Agent')
    });

    res.status(403).json({
      success: false,
      message: '存取被拒絕',
      errorCode: 'IP_BLOCKED'
    });
    return;
  }

  next();
};

// 進階速率限制 - 認證相關
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 分鐘
  max: 5, // 每個 IP 最多 5 次嘗試
  message: {
    success: false,
    message: '認證嘗試過於頻繁，請稍後再試',
    errorCode: 'AUTH_RATE_LIMIT'
  },
  handler: (req: any, res: any) => {
    SecurityMonitor.recordSuspiciousActivity(req, 'excessive_auth_attempts', 'high');
    SecurityMonitor.recordFailedAttempt(req.ip || 'unknown');
    
    res.status(429).json({
      success: false,
      message: '認證嘗試過於頻繁，請稍後再試',
      errorCode: 'AUTH_RATE_LIMIT'
    });
  }
});

// 進階速率限制 - API 請求
export const apiRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 分鐘
  max: 100, // 每個 IP 每分鐘最多 100 個請求
  message: {
    success: false,
    message: 'API 請求過於頻繁，請稍後再試',
    errorCode: 'API_RATE_LIMIT'
  },
  handler: (req: any, res: any) => {
    SecurityMonitor.recordSuspiciousActivity(req, 'excessive_api_requests', 'medium');
    
    res.status(429).json({
      success: false,
      message: 'API 請求過於頻繁，請稍後再試',
      errorCode: 'API_RATE_LIMIT'
    });
  }
});

// 檔案上傳速率限制
export const fileUploadRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 分鐘
  max: 10, // 每分鐘最多 10 個檔案上傳
  message: {
    success: false,
    message: '檔案上傳過於頻繁，請稍後再試',
    errorCode: 'FILE_UPLOAD_RATE_LIMIT'
  }
});

// 慢速攻擊防護
export const slowDownMiddleware = slowDown({
  windowMs: 15 * 60 * 1000,
  delayAfter: 50,
  delayMs: 500,
  maxDelayMs: 20000
} as any);

// 請求大小限制中間件
export const requestSizeLimit = (maxSize: number) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const contentLength = parseInt(req.get('Content-Length') || '0', 10);
    
    if (contentLength > maxSize) {
      SecurityMonitor.recordSuspiciousActivity(req, 'oversized_request', 'medium');
      
      res.status(413).json({
        success: false,
        message: '請求內容過大',
        errorCode: 'REQUEST_TOO_LARGE'
      });
      return;
    }
    
    next();
  };
};

// SQL 注入檢測中間件
export const sqlInjectionDetection = (req: Request, res: Response, next: NextFunction) => {
  const suspiciousPatterns = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION)\b)/i,
    /(--|\/\*|\*\/|;|'|")/,
    /(\bOR\b|\bAND\b).*?[=<>]/i,
    /\b(SCRIPT|JAVASCRIPT|VBSCRIPT|ONLOAD|ONERROR)\b/i
  ];

  const checkForSQLInjection = (obj: any, path: string = ''): boolean => {
    if (typeof obj === 'string') {
      return suspiciousPatterns.some(pattern => pattern.test(obj));
    }
    
    if (typeof obj === 'object' && obj !== null) {
      for (const [key, value] of Object.entries(obj)) {
        if (checkForSQLInjection(value, `${path}.${key}`)) {
          return true;
        }
      }
    }
    
    return false;
  };

  // 檢查請求體、查詢參數和路徑參數
  const hasInjection = 
    checkForSQLInjection(req.body) ||
    checkForSQLInjection(req.query) ||
    checkForSQLInjection(req.params);

  if (hasInjection) {
    SecurityMonitor.recordSuspiciousActivity(req, 'sql_injection_attempt', 'high');
    
    return res.status(400).json({
      success: false,
      message: '請求包含不安全的內容',
      errorCode: 'MALICIOUS_REQUEST'
    });
  }

  next();
};

// XSS 防護中間件
export const xssProtection = (req: Request, res: Response, next: NextFunction) => {
  const xssPatterns = [
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi,
    /<img[^>]+src[\\s]*=[\\s]*["\']javascript:/gi
  ];

  const sanitizeString = (str: string): string => {
    return str.replace(/[<>'"]/g, (match) => {
      const entities: Record<string, string> = {
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#x27;'
      };
      return entities[match] || match;
    });
  };

  const checkAndSanitize = (obj: any): any => {
    if (typeof obj === 'string') {
      const hasXSS = xssPatterns.some(pattern => pattern.test(obj));
      if (hasXSS) {
        SecurityMonitor.recordSuspiciousActivity(req, 'xss_attempt', 'high');
        return sanitizeString(obj);
      }
      return obj;
    }
    
    if (typeof obj === 'object' && obj !== null) {
      const sanitized: any = Array.isArray(obj) ? [] : {};
      for (const [key, value] of Object.entries(obj)) {
        sanitized[key] = checkAndSanitize(value);
      }
      return sanitized;
    }
    
    return obj;
  };

  // 清理請求數據
  req.body = checkAndSanitize(req.body);
  req.query = checkAndSanitize(req.query);

  next();
};

// 異常行為檢測中間件
export const anomalyDetection = (req: Request, res: Response, next: NextFunction) => {
  const userAgent = req.get('User-Agent') || '';
  const ip = req.ip || 'unknown';

  // 檢測異常 User-Agent
  if (!userAgent || userAgent.length < 10 || userAgent.includes('bot') || userAgent.includes('crawler')) {
    SecurityMonitor.recordSuspiciousActivity(req, 'suspicious_user_agent', 'low');
  }

  // 檢測異常請求頻率
  const failedAttempts = SecurityMonitor.getFailedAttempts(ip);
  if (failedAttempts > 10) {
    SecurityMonitor.recordSuspiciousActivity(req, 'excessive_failed_attempts', 'high');
  }

  // 檢測異常請求路徑
  const suspiciousPaths = [
    '/admin', '/wp-admin', '/.env', '/config', '/backup',
    '/phpmyadmin', '/mysql', '/database', '/api/v1/admin'
  ];
  
  if (suspiciousPaths.some(path => req.path.includes(path))) {
    SecurityMonitor.recordSuspiciousActivity(req, 'suspicious_path_access', 'medium');
  }

  // 檢測異常請求頭
  const suspiciousHeaders = ['x-forwarded-for', 'x-real-ip', 'x-originating-ip'];
  const hasSuspiciousHeaders = suspiciousHeaders.some(header => 
    req.get(header) && req.get(header) !== req.ip
  );
  
  if (hasSuspiciousHeaders) {
    SecurityMonitor.recordSuspiciousActivity(req, 'header_manipulation', 'medium');
  }

  next();
};

// CSRF 保護中間件
export const csrfProtection = (req: Request, res: Response, next: NextFunction) => {
  // 跳過 GET 請求和 OPTIONS 請求
  if (req.method === 'GET' || req.method === 'OPTIONS') {
    return next();
  }

  const origin = req.get('Origin');
  const referer = req.get('Referer');
  const allowedOrigins = process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'];

  // 檢查 Origin 或 Referer
  if (!origin && !referer) {
    SecurityMonitor.recordSuspiciousActivity(req, 'missing_origin_referer', 'medium');
    return res.status(403).json({
      success: false,
      message: '請求來源驗證失敗',
      errorCode: 'CSRF_PROTECTION'
    });
  }

  const requestOrigin = origin || (referer ? new URL(referer).origin : '');
  
  if (!allowedOrigins.includes(requestOrigin)) {
    SecurityMonitor.recordSuspiciousActivity(req, 'invalid_origin', 'high');
    return res.status(403).json({
      success: false,
      message: '請求來源不被允許',
      errorCode: 'INVALID_ORIGIN'
    });
  }

  next();
};

// 安全標頭中間件
export const securityHeaders = (req: Request, res: Response, next: NextFunction) => {
  // 設置安全標頭
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  
  // 移除可能洩露信息的標頭
  res.removeHeader('X-Powered-By');
  res.removeHeader('Server');

  next();
};

// 導出安全監控實例
export { SecurityMonitor };

export default {
  ipBlockingMiddleware,
  authRateLimit,
  apiRateLimit,
  fileUploadRateLimit,
  slowDownMiddleware,
  requestSizeLimit,
  sqlInjectionDetection,
  xssProtection,
  anomalyDetection,
  csrfProtection,
  securityHeaders,
  SecurityMonitor
};