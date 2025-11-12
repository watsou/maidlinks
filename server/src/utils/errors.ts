import { logger } from './logger';

// 基礎錯誤類別
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly errorCode: string;
  public readonly details?: any;

  constructor(
    message: string,
    statusCode: number = 500,
    errorCode: string = 'INTERNAL_ERROR',
    isOperational: boolean = true,
    details?: any
  ) {
    super(message);
    
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.errorCode = errorCode;
    this.details = details;
    
    Error.captureStackTrace(this, this.constructor);
  }
}

// 驗證錯誤
export class ValidationError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 400, 'VALIDATION_ERROR', true, details);
  }
}

// 認證錯誤
export class AuthenticationError extends AppError {
  constructor(message: string = '認證失敗') {
    super(message, 401, 'AUTHENTICATION_ERROR');
  }
}

// 授權錯誤
export class AuthorizationError extends AppError {
  constructor(message: string = '權限不足') {
    super(message, 403, 'AUTHORIZATION_ERROR');
  }
}

// 資源未找到錯誤
export class NotFoundError extends AppError {
  constructor(resource: string = '資源') {
    super(`${resource}未找到`, 404, 'NOT_FOUND_ERROR');
  }
}

// 衝突錯誤
export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409, 'CONFLICT_ERROR');
  }
}

// 速率限制錯誤
export class RateLimitError extends AppError {
  constructor(message: string = '請求過於頻繁') {
    super(message, 429, 'RATE_LIMIT_ERROR');
  }
}

// 外部服務錯誤
export class ExternalServiceError extends AppError {
  constructor(service: string, message?: string) {
    super(
      message || `${service} 服務暫時不可用`,
      503,
      'EXTERNAL_SERVICE_ERROR',
      true,
      { service }
    );
  }
}

// 資料庫錯誤
export class DatabaseError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 500, 'DATABASE_ERROR', true, details);
  }
}

// 檔案處理錯誤
export class FileProcessingError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 400, 'FILE_PROCESSING_ERROR', true, details);
  }
}

// 錯誤處理工具類
export class ErrorHandler {
  // 處理已知的操作錯誤
  public static handleOperationalError(error: AppError): {
    success: false;
    message: string;
    errorCode: string;
    details?: any;
  } {
    logger.warn('Operational Error', {
      message: error.message,
      statusCode: error.statusCode,
      errorCode: error.errorCode,
      details: error.details,
      stack: error.stack
    });

    return {
      success: false,
      message: error.message,
      errorCode: error.errorCode,
      ...(error.details && { details: error.details })
    };
  }

  // 處理程式錯誤
  public static handleProgrammerError(error: Error): {
    success: false;
    message: string;
    errorCode: string;
  } {
    logger.error('Programmer Error', error, {
      stack: error.stack
    });

    return {
      success: false,
      message: process.env.NODE_ENV === 'production' 
        ? '系統發生錯誤，請稍後再試' 
        : error.message,
      errorCode: 'INTERNAL_ERROR'
    };
  }

  // 處理資料庫錯誤
  public static handleDatabaseError(error: any): AppError {
    logger.error('Database Error', error);

    // PostgreSQL 錯誤碼處理
    switch (error.code) {
      case '23505': // unique_violation
        return new ConflictError('資料已存在');
      case '23503': // foreign_key_violation
        return new ValidationError('關聯資料不存在');
      case '23502': // not_null_violation
        return new ValidationError('必填欄位不能為空');
      case '22001': // string_data_right_truncation
        return new ValidationError('資料長度超過限制');
      case '08006': // connection_failure
        return new DatabaseError('資料庫連接失敗');
      default:
        return new DatabaseError('資料庫操作失敗', {
          code: error.code,
          detail: error.detail
        });
    }
  }

  // 處理 JWT 錯誤
  public static handleJWTError(error: any): AppError {
    switch (error.name) {
      case 'JsonWebTokenError':
        return new AuthenticationError('Token 格式錯誤');
      case 'TokenExpiredError':
        return new AuthenticationError('Token 已過期');
      case 'NotBeforeError':
        return new AuthenticationError('Token 尚未生效');
      default:
        return new AuthenticationError('Token 驗證失敗');
    }
  }

  // 處理 Multer 檔案上傳錯誤
  public static handleMulterError(error: any): AppError {
    switch (error.code) {
      case 'LIMIT_FILE_SIZE':
        return new FileProcessingError('檔案大小超過限制');
      case 'LIMIT_FILE_COUNT':
        return new FileProcessingError('檔案數量超過限制');
      case 'LIMIT_UNEXPECTED_FILE':
        return new FileProcessingError('不支援的檔案類型');
      default:
        return new FileProcessingError('檔案上傳失敗');
    }
  }

  // 處理外部 API 錯誤
  public static handleExternalAPIError(service: string, error: any): AppError {
    logger.error(`External API Error - ${service}`, error);

    if (error.response) {
      const status = error.response.status;
      const message = error.response.data?.message || error.message;

      if (status >= 400 && status < 500) {
        return new ValidationError(`${service} API 請求錯誤: ${message}`);
      } else if (status >= 500) {
        return new ExternalServiceError(service, `${service} 服務暫時不可用`);
      }
    }

    return new ExternalServiceError(service);
  }
}

// 錯誤響應格式化
export const formatErrorResponse = (error: AppError | Error) => {
  if (error instanceof AppError) {
    return ErrorHandler.handleOperationalError(error);
  } else {
    return ErrorHandler.handleProgrammerError(error);
  }
};

// 異步錯誤包裝器
export const asyncHandler = (fn: Function) => {
  return (req: any, res: any, next: any) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// 錯誤類型檢查
export const isOperationalError = (error: Error): boolean => {
  if (error instanceof AppError) {
    return error.isOperational;
  }
  return false;
};

// 錯誤統計
export class ErrorStats {
  private static errorCounts = new Map<string, number>();
  private static lastReset = Date.now();

  public static recordError(errorCode: string): void {
    const current = this.errorCounts.get(errorCode) || 0;
    this.errorCounts.set(errorCode, current + 1);

    // 每小時重置統計
    if (Date.now() - this.lastReset > 3600000) {
      this.resetStats();
    }
  }

  public static getStats(): Record<string, number> {
    return Object.fromEntries(this.errorCounts);
  }

  public static resetStats(): void {
    this.errorCounts.clear();
    this.lastReset = Date.now();
  }
}

export default {
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  ExternalServiceError,
  DatabaseError,
  FileProcessingError,
  ErrorHandler,
  formatErrorResponse,
  asyncHandler,
  isOperationalError,
  ErrorStats
};