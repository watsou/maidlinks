"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestLogger = exports.logger = exports.Logger = exports.LogLevel = void 0;
const winston_1 = __importDefault(require("winston"));
const path_1 = __importDefault(require("path"));
// 定義日誌級別
var LogLevel;
(function (LogLevel) {
    LogLevel["ERROR"] = "error";
    LogLevel["WARN"] = "warn";
    LogLevel["INFO"] = "info";
    LogLevel["HTTP"] = "http";
    LogLevel["DEBUG"] = "debug";
})(LogLevel || (exports.LogLevel = LogLevel = {}));
// 定義日誌格式
const logFormat = winston_1.default.format.combine(winston_1.default.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss'
}), winston_1.default.format.errors({ stack: true }), winston_1.default.format.json(), winston_1.default.format.printf(({ timestamp, level, message, stack, ...meta }) => {
    let log = `${timestamp} [${level.toUpperCase()}]: ${message}`;
    if (Object.keys(meta).length > 0) {
        log += ` | Meta: ${JSON.stringify(meta)}`;
    }
    if (stack) {
        log += `\nStack: ${stack}`;
    }
    return log;
}));
// 創建 Winston logger 實例
const winstonLogger = winston_1.default.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: logFormat,
    defaultMeta: {
        service: 'domestic-helper-platform',
        environment: process.env.NODE_ENV || 'development'
    },
    transports: [
        // 錯誤日誌文件
        new winston_1.default.transports.File({
            filename: path_1.default.join(process.cwd(), 'logs', 'error.log'),
            level: 'error',
            maxsize: 5242880, // 5MB
            maxFiles: 5,
        }),
        // 組合日誌文件
        new winston_1.default.transports.File({
            filename: path_1.default.join(process.cwd(), 'logs', 'combined.log'),
            maxsize: 5242880, // 5MB
            maxFiles: 5,
        }),
        // HTTP 請求日誌
        new winston_1.default.transports.File({
            filename: path_1.default.join(process.cwd(), 'logs', 'http.log'),
            level: 'http',
            maxsize: 5242880, // 5MB
            maxFiles: 3,
        })
    ],
    // 異常處理
    exceptionHandlers: [
        new winston_1.default.transports.File({
            filename: path_1.default.join(process.cwd(), 'logs', 'exceptions.log')
        })
    ],
    // 未捕獲的 Promise rejection
    rejectionHandlers: [
        new winston_1.default.transports.File({
            filename: path_1.default.join(process.cwd(), 'logs', 'rejections.log')
        })
    ]
});
// 開發環境下添加控制台輸出
if (process.env.NODE_ENV !== 'production') {
    winstonLogger.add(new winston_1.default.transports.Console({
        format: winston_1.default.format.combine(winston_1.default.format.colorize(), winston_1.default.format.simple())
    }));
}
// 日誌工具類
class Logger {
    constructor() {
        this.winston = winstonLogger;
    }
    static getInstance() {
        if (!Logger.instance) {
            Logger.instance = new Logger();
        }
        return Logger.instance;
    }
    // 錯誤日誌
    error(message, error, meta) {
        this.winston.error(message, {
            error: error?.message || error,
            stack: error?.stack,
            ...meta
        });
    }
    // 警告日誌
    warn(message, meta) {
        this.winston.warn(message, meta);
    }
    // 信息日誌
    info(message, meta) {
        this.winston.info(message, meta);
    }
    // HTTP 請求日誌
    http(message, meta) {
        this.winston.http(message, meta);
    }
    // 調試日誌
    debug(message, meta) {
        this.winston.debug(message, meta);
    }
    // 用戶操作日誌
    userAction(userId, action, details) {
        this.winston.info('User Action', {
            userId,
            action,
            details,
            category: 'user_action'
        });
    }
    // 安全事件日誌
    security(event, details) {
        this.winston.warn('Security Event', {
            event,
            details,
            category: 'security',
            timestamp: new Date().toISOString()
        });
    }
    // 系統性能日誌
    performance(operation, duration, meta) {
        this.winston.info('Performance Metric', {
            operation,
            duration,
            category: 'performance',
            ...meta
        });
    }
    // 業務邏輯日誌
    business(event, data) {
        this.winston.info('Business Event', {
            event,
            data,
            category: 'business'
        });
    }
}
exports.Logger = Logger;
// 導出單例實例
exports.logger = Logger.getInstance();
// 請求日誌中間件
const requestLogger = (req, res, next) => {
    const start = Date.now();
    // 記錄請求開始
    exports.logger.http('Request Started', {
        method: req.method,
        url: req.url,
        userAgent: req.get('User-Agent'),
        ip: req.ip,
        userId: req.user?.id
    });
    // 監聽響應完成
    res.on('finish', () => {
        const duration = Date.now() - start;
        exports.logger.http('Request Completed', {
            method: req.method,
            url: req.url,
            statusCode: res.statusCode,
            duration,
            userId: req.user?.id
        });
        // 記錄性能指標
        if (duration > 1000) {
            exports.logger.performance('Slow Request', duration, {
                method: req.method,
                url: req.url,
                statusCode: res.statusCode
            });
        }
    });
    next();
};
exports.requestLogger = requestLogger;
exports.default = exports.logger;
//# sourceMappingURL=logger.js.map