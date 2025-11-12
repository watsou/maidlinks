"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ErrorStats = exports.isOperationalError = exports.asyncHandler = exports.formatErrorResponse = exports.ErrorHandler = exports.FileProcessingError = exports.DatabaseError = exports.ExternalServiceError = exports.RateLimitError = exports.ConflictError = exports.NotFoundError = exports.AuthorizationError = exports.AuthenticationError = exports.ValidationError = exports.AppError = void 0;
const logger_1 = require("./logger");
// 基礎錯誤類別
class AppError extends Error {
    constructor(message, statusCode = 500, errorCode = 'INTERNAL_ERROR', isOperational = true, details) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = isOperational;
        this.errorCode = errorCode;
        this.details = details;
        Error.captureStackTrace(this, this.constructor);
    }
}
exports.AppError = AppError;
// 驗證錯誤
class ValidationError extends AppError {
    constructor(message, details) {
        super(message, 400, 'VALIDATION_ERROR', true, details);
    }
}
exports.ValidationError = ValidationError;
// 認證錯誤
class AuthenticationError extends AppError {
    constructor(message = '認證失敗') {
        super(message, 401, 'AUTHENTICATION_ERROR');
    }
}
exports.AuthenticationError = AuthenticationError;
// 授權錯誤
class AuthorizationError extends AppError {
    constructor(message = '權限不足') {
        super(message, 403, 'AUTHORIZATION_ERROR');
    }
}
exports.AuthorizationError = AuthorizationError;
// 資源未找到錯誤
class NotFoundError extends AppError {
    constructor(resource = '資源') {
        super(`${resource}未找到`, 404, 'NOT_FOUND_ERROR');
    }
}
exports.NotFoundError = NotFoundError;
// 衝突錯誤
class ConflictError extends AppError {
    constructor(message) {
        super(message, 409, 'CONFLICT_ERROR');
    }
}
exports.ConflictError = ConflictError;
// 速率限制錯誤
class RateLimitError extends AppError {
    constructor(message = '請求過於頻繁') {
        super(message, 429, 'RATE_LIMIT_ERROR');
    }
}
exports.RateLimitError = RateLimitError;
// 外部服務錯誤
class ExternalServiceError extends AppError {
    constructor(service, message) {
        super(message || `${service} 服務暫時不可用`, 503, 'EXTERNAL_SERVICE_ERROR', true, { service });
    }
}
exports.ExternalServiceError = ExternalServiceError;
// 資料庫錯誤
class DatabaseError extends AppError {
    constructor(message, details) {
        super(message, 500, 'DATABASE_ERROR', true, details);
    }
}
exports.DatabaseError = DatabaseError;
// 檔案處理錯誤
class FileProcessingError extends AppError {
    constructor(message, details) {
        super(message, 400, 'FILE_PROCESSING_ERROR', true, details);
    }
}
exports.FileProcessingError = FileProcessingError;
// 錯誤處理工具類
class ErrorHandler {
    // 處理已知的操作錯誤
    static handleOperationalError(error) {
        logger_1.logger.warn('Operational Error', {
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
    static handleProgrammerError(error) {
        logger_1.logger.error('Programmer Error', error, {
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
    static handleDatabaseError(error) {
        logger_1.logger.error('Database Error', error);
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
    static handleJWTError(error) {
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
    static handleMulterError(error) {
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
    static handleExternalAPIError(service, error) {
        logger_1.logger.error(`External API Error - ${service}`, error);
        if (error.response) {
            const status = error.response.status;
            const message = error.response.data?.message || error.message;
            if (status >= 400 && status < 500) {
                return new ValidationError(`${service} API 請求錯誤: ${message}`);
            }
            else if (status >= 500) {
                return new ExternalServiceError(service, `${service} 服務暫時不可用`);
            }
        }
        return new ExternalServiceError(service);
    }
}
exports.ErrorHandler = ErrorHandler;
// 錯誤響應格式化
const formatErrorResponse = (error) => {
    if (error instanceof AppError) {
        return ErrorHandler.handleOperationalError(error);
    }
    else {
        return ErrorHandler.handleProgrammerError(error);
    }
};
exports.formatErrorResponse = formatErrorResponse;
// 異步錯誤包裝器
const asyncHandler = (fn) => {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};
exports.asyncHandler = asyncHandler;
// 錯誤類型檢查
const isOperationalError = (error) => {
    if (error instanceof AppError) {
        return error.isOperational;
    }
    return false;
};
exports.isOperationalError = isOperationalError;
// 錯誤統計
class ErrorStats {
    static recordError(errorCode) {
        const current = this.errorCounts.get(errorCode) || 0;
        this.errorCounts.set(errorCode, current + 1);
        // 每小時重置統計
        if (Date.now() - this.lastReset > 3600000) {
            this.resetStats();
        }
    }
    static getStats() {
        return Object.fromEntries(this.errorCounts);
    }
    static resetStats() {
        this.errorCounts.clear();
        this.lastReset = Date.now();
    }
}
exports.ErrorStats = ErrorStats;
ErrorStats.errorCounts = new Map();
ErrorStats.lastReset = Date.now();
exports.default = {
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
    formatErrorResponse: exports.formatErrorResponse,
    asyncHandler: exports.asyncHandler,
    isOperationalError: exports.isOperationalError,
    ErrorStats
};
//# sourceMappingURL=errors.js.map