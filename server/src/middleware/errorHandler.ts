import { Request, Response, NextFunction } from 'express';
import { 
  AppError, 
  ErrorHandler, 
  formatErrorResponse, 
  isOperationalError,
  ErrorStats 
} from '../utils/errors';
import { logger } from '../utils/logger';

// 全域錯誤處理中間件
export const globalErrorHandler = (
  error: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // 記錄錯誤統計
  if (error instanceof AppError) {
    ErrorStats.recordError(error.errorCode);
  } else {
    ErrorStats.recordError('UNKNOWN_ERROR');
  }

  // 處理不同類型的錯誤
  let appError: AppError;

  if (error instanceof AppError) {
    appError = error;
  } else {
    // 處理特定的系統錯誤
    if (error.name === 'ValidationError') {
      appError = ErrorHandler.handleDatabaseError(error);
    } else if (error.name?.includes('JWT')) {
      appError = ErrorHandler.handleJWTError(error);
    } else if (error.name === 'MulterError') {
      appError = ErrorHandler.handleMulterError(error);
    } else {
      // 未知錯誤
      appError = new AppError(
        process.env.NODE_ENV === 'production' 
          ? '系統發生錯誤，請稍後再試' 
          : error.message,
        500,
        'INTERNAL_ERROR',
        false
      );
    }
  }

  // 記錄錯誤日誌
  if (appError.isOperational) {
    logger.warn('Operational Error Handled', {
      message: appError.message,
      statusCode: appError.statusCode,
      errorCode: appError.errorCode,
      url: req.url,
      method: req.method,
      userId: req.user?.id,
      userAgent: req.get('User-Agent'),
      ip: req.ip
    });
  } else {
    logger.error('System Error Handled', error, {
      url: req.url,
      method: req.method,
      userId: req.user?.id,
      userAgent: req.get('User-Agent'),
      ip: req.ip,
      body: req.body,
      params: req.params,
      query: req.query
    });
  }

  // 格式化錯誤響應
  const errorResponse = formatErrorResponse(appError);

  // 發送錯誤響應
  res.status(appError.statusCode).json(errorResponse);
};

// 404 錯誤處理中間件
export const notFoundHandler = (req: Request, res: Response, next: NextFunction): void => {
  logger.warn('Route Not Found', {
    url: req.url,
    method: req.method,
    userAgent: req.get('User-Agent'),
    ip: req.ip
  });

  const error = new AppError(
    `路由 ${req.method} ${req.url} 不存在`,
    404,
    'ROUTE_NOT_FOUND'
  );

  next(error);
};

// 未捕獲異常處理
export const handleUncaughtException = (): void => {
  process.on('uncaughtException', (error: Error) => {
    logger.error('Uncaught Exception', error, {
      type: 'uncaughtException',
      pid: process.pid
    });

    // 優雅關閉
    process.exit(1);
  });
};

// 未處理的 Promise rejection
export const handleUnhandledRejection = (): void => {
  process.on('unhandledRejection', (reason: any, promise: Promise<any>) => {
    logger.error('Unhandled Rejection', new Error(reason), {
      type: 'unhandledRejection',
      reason: reason?.toString(),
      pid: process.pid
    });

    // 優雅關閉
    process.exit(1);
  });
};

// 驗證錯誤處理
export const validationErrorHandler = (
  validationResult: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (!validationResult.isEmpty()) {
    const errors = validationResult.array();
    
    logger.warn('Validation Error', {
      errors,
      url: req.url,
      method: req.method,
      body: req.body,
      userId: req.user?.id
    });

    const error = new AppError(
      '輸入資料驗證失敗',
      400,
      'VALIDATION_ERROR',
      true,
      { errors }
    );

    next(error);
    return;
  }

  next();
};

// 速率限制錯誤處理
export const rateLimitErrorHandler = (req: Request, res: Response): void => {
  logger.security('Rate Limit Exceeded', {
    ip: req.ip,
    url: req.url,
    method: req.method,
    userAgent: req.get('User-Agent'),
    userId: req.user?.id
  });

  res.status(429).json({
    success: false,
    message: '請求過於頻繁，請稍後再試',
    errorCode: 'RATE_LIMIT_EXCEEDED',
    retryAfter: 60
  });
};

// 安全錯誤處理
export const securityErrorHandler = (
  type: string,
  details: any,
  req: Request,
  res: Response
): void => {
  logger.security('Security Violation', {
    type,
    details,
    ip: req.ip,
    url: req.url,
    method: req.method,
    userAgent: req.get('User-Agent'),
    userId: req.user?.id
  });

  res.status(403).json({
    success: false,
    message: '安全驗證失敗',
    errorCode: 'SECURITY_VIOLATION'
  });
};

// 錯誤恢復中間件
export const errorRecoveryMiddleware = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // 嘗試從特定錯誤中恢復
  if (error.message.includes('ECONNRESET')) {
    logger.warn('Connection Reset - Attempting Recovery', {
      url: req.url,
      method: req.method
    });

    res.status(503).json({
      success: false,
      message: '連接中斷，請重試',
      errorCode: 'CONNECTION_RESET'
    });
    return;
  }

  if (error.message.includes('ETIMEDOUT')) {
    logger.warn('Request Timeout - Attempting Recovery', {
      url: req.url,
      method: req.method
    });

    res.status(408).json({
      success: false,
      message: '請求超時，請重試',
      errorCode: 'REQUEST_TIMEOUT'
    });
    return;
  }

  // 無法恢復，傳遞給全域錯誤處理器
  next(error);
};

// 健康檢查錯誤處理
export const healthCheckErrorHandler = (error: any): {
  status: string;
  errors: string[];
} => {
  const errors: string[] = [];

  if (error.database) {
    errors.push('資料庫連接失敗');
  }

  if (error.redis) {
    errors.push('Redis 連接失敗');
  }

  if (error.whatsapp) {
    errors.push('WhatsApp 服務不可用');
  }

  if (error.storage) {
    errors.push('檔案儲存服務不可用');
  }

  logger.error('Health Check Failed', new Error('Health check failed'), {
    errors,
    details: error
  });

  return {
    status: errors.length > 0 ? 'unhealthy' : 'healthy',
    errors
  };
};

// 錯誤監控和警報
export class ErrorMonitor {
  private static errorThreshold = 10; // 每分鐘錯誤閾值
  private static errorCount = 0;
  private static lastReset = Date.now();

  public static recordError(): void {
    this.errorCount++;

    // 每分鐘重置計數
    if (Date.now() - this.lastReset > 60000) {
      this.errorCount = 1;
      this.lastReset = Date.now();
    }

    // 檢查是否超過閾值
    if (this.errorCount >= this.errorThreshold) {
      this.triggerAlert();
    }
  }

  private static triggerAlert(): void {
    logger.error('High Error Rate Alert', new Error('Error rate exceeded threshold'), {
      errorCount: this.errorCount,
      threshold: this.errorThreshold,
      timeWindow: '1 minute'
    });

    // 這裡可以整合外部警報系統
    // 例如：發送郵件、Slack 通知、簡訊等
  }

  public static getErrorRate(): number {
    return this.errorCount;
  }
}

export default {
  globalErrorHandler,
  notFoundHandler,
  handleUncaughtException,
  handleUnhandledRejection,
  validationErrorHandler,
  rateLimitErrorHandler,
  securityErrorHandler,
  errorRecoveryMiddleware,
  healthCheckErrorHandler,
  ErrorMonitor
};