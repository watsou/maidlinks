"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ErrorMonitor = exports.healthCheckErrorHandler = exports.errorRecoveryMiddleware = exports.securityErrorHandler = exports.rateLimitErrorHandler = exports.validationErrorHandler = exports.handleUnhandledRejection = exports.handleUncaughtException = exports.notFoundHandler = exports.globalErrorHandler = void 0;
const errors_1 = require("../utils/errors");
const logger_1 = require("../utils/logger");
// 全域錯誤處理中間件
const globalErrorHandler = (error, req, res, next) => {
    // 記錄錯誤統計
    if (error instanceof errors_1.AppError) {
        errors_1.ErrorStats.recordError(error.errorCode);
    }
    else {
        errors_1.ErrorStats.recordError('UNKNOWN_ERROR');
    }
    // 處理不同類型的錯誤
    let appError;
    if (error instanceof errors_1.AppError) {
        appError = error;
    }
    else {
        // 處理特定的系統錯誤
        if (error.name === 'ValidationError') {
            appError = errors_1.ErrorHandler.handleDatabaseError(error);
        }
        else if (error.name?.includes('JWT')) {
            appError = errors_1.ErrorHandler.handleJWTError(error);
        }
        else if (error.name === 'MulterError') {
            appError = errors_1.ErrorHandler.handleMulterError(error);
        }
        else {
            // 未知錯誤
            appError = new errors_1.AppError(process.env.NODE_ENV === 'production'
                ? '系統發生錯誤，請稍後再試'
                : error.message, 500, 'INTERNAL_ERROR', false);
        }
    }
    // 記錄錯誤日誌
    if (appError.isOperational) {
        logger_1.logger.warn('Operational Error Handled', {
            message: appError.message,
            statusCode: appError.statusCode,
            errorCode: appError.errorCode,
            url: req.url,
            method: req.method,
            userId: req.user?.id,
            userAgent: req.get('User-Agent'),
            ip: req.ip
        });
    }
    else {
        logger_1.logger.error('System Error Handled', error, {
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
    const errorResponse = (0, errors_1.formatErrorResponse)(appError);
    // 發送錯誤響應
    res.status(appError.statusCode).json(errorResponse);
};
exports.globalErrorHandler = globalErrorHandler;
// 404 錯誤處理中間件
const notFoundHandler = (req, res, next) => {
    logger_1.logger.warn('Route Not Found', {
        url: req.url,
        method: req.method,
        userAgent: req.get('User-Agent'),
        ip: req.ip
    });
    const error = new errors_1.AppError(`路由 ${req.method} ${req.url} 不存在`, 404, 'ROUTE_NOT_FOUND');
    next(error);
};
exports.notFoundHandler = notFoundHandler;
// 未捕獲異常處理
const handleUncaughtException = () => {
    process.on('uncaughtException', (error) => {
        logger_1.logger.error('Uncaught Exception', error, {
            type: 'uncaughtException',
            pid: process.pid
        });
        // 優雅關閉
        process.exit(1);
    });
};
exports.handleUncaughtException = handleUncaughtException;
// 未處理的 Promise rejection
const handleUnhandledRejection = () => {
    process.on('unhandledRejection', (reason, promise) => {
        logger_1.logger.error('Unhandled Rejection', new Error(reason), {
            type: 'unhandledRejection',
            reason: reason?.toString(),
            pid: process.pid
        });
        // 優雅關閉
        process.exit(1);
    });
};
exports.handleUnhandledRejection = handleUnhandledRejection;
// 驗證錯誤處理
const validationErrorHandler = (validationResult, req, res, next) => {
    if (!validationResult.isEmpty()) {
        const errors = validationResult.array();
        logger_1.logger.warn('Validation Error', {
            errors,
            url: req.url,
            method: req.method,
            body: req.body,
            userId: req.user?.id
        });
        const error = new errors_1.AppError('輸入資料驗證失敗', 400, 'VALIDATION_ERROR', true, { errors });
        next(error);
        return;
    }
    next();
};
exports.validationErrorHandler = validationErrorHandler;
// 速率限制錯誤處理
const rateLimitErrorHandler = (req, res) => {
    logger_1.logger.security('Rate Limit Exceeded', {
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
exports.rateLimitErrorHandler = rateLimitErrorHandler;
// 安全錯誤處理
const securityErrorHandler = (type, details, req, res) => {
    logger_1.logger.security('Security Violation', {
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
exports.securityErrorHandler = securityErrorHandler;
// 錯誤恢復中間件
const errorRecoveryMiddleware = (error, req, res, next) => {
    // 嘗試從特定錯誤中恢復
    if (error.message.includes('ECONNRESET')) {
        logger_1.logger.warn('Connection Reset - Attempting Recovery', {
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
        logger_1.logger.warn('Request Timeout - Attempting Recovery', {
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
exports.errorRecoveryMiddleware = errorRecoveryMiddleware;
// 健康檢查錯誤處理
const healthCheckErrorHandler = (error) => {
    const errors = [];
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
    logger_1.logger.error('Health Check Failed', new Error('Health check failed'), {
        errors,
        details: error
    });
    return {
        status: errors.length > 0 ? 'unhealthy' : 'healthy',
        errors
    };
};
exports.healthCheckErrorHandler = healthCheckErrorHandler;
// 錯誤監控和警報
class ErrorMonitor {
    static recordError() {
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
    static triggerAlert() {
        logger_1.logger.error('High Error Rate Alert', new Error('Error rate exceeded threshold'), {
            errorCount: this.errorCount,
            threshold: this.errorThreshold,
            timeWindow: '1 minute'
        });
        // 這裡可以整合外部警報系統
        // 例如：發送郵件、Slack 通知、簡訊等
    }
    static getErrorRate() {
        return this.errorCount;
    }
}
exports.ErrorMonitor = ErrorMonitor;
ErrorMonitor.errorThreshold = 10; // 每分鐘錯誤閾值
ErrorMonitor.errorCount = 0;
ErrorMonitor.lastReset = Date.now();
exports.default = {
    globalErrorHandler: exports.globalErrorHandler,
    notFoundHandler: exports.notFoundHandler,
    handleUncaughtException: exports.handleUncaughtException,
    handleUnhandledRejection: exports.handleUnhandledRejection,
    validationErrorHandler: exports.validationErrorHandler,
    rateLimitErrorHandler: exports.rateLimitErrorHandler,
    securityErrorHandler: exports.securityErrorHandler,
    errorRecoveryMiddleware: exports.errorRecoveryMiddleware,
    healthCheckErrorHandler: exports.healthCheckErrorHandler,
    ErrorMonitor
};
//# sourceMappingURL=errorHandler.js.map