import winston from 'winston';
import path from 'path';

// 定義日誌級別
export enum LogLevel {
  ERROR = 'error',
  WARN = 'warn',
  INFO = 'info',
  HTTP = 'http',
  DEBUG = 'debug'
}

// 定義日誌格式
const logFormat = winston.format.combine(
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss'
  }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.printf(({ timestamp, level, message, stack, ...meta }) => {
    let log = `${timestamp} [${level.toUpperCase()}]: ${message}`;
    
    if (Object.keys(meta).length > 0) {
      log += ` | Meta: ${JSON.stringify(meta)}`;
    }
    
    if (stack) {
      log += `\nStack: ${stack}`;
    }
    
    return log;
  })
);

// 創建 Winston logger 實例
const winstonLogger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: logFormat,
  defaultMeta: {
    service: 'domestic-helper-platform',
    environment: process.env.NODE_ENV || 'development'
  },
  transports: [
    // 錯誤日誌文件
    new winston.transports.File({
      filename: path.join(process.cwd(), 'logs', 'error.log'),
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    
    // 組合日誌文件
    new winston.transports.File({
      filename: path.join(process.cwd(), 'logs', 'combined.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    
    // HTTP 請求日誌
    new winston.transports.File({
      filename: path.join(process.cwd(), 'logs', 'http.log'),
      level: 'http',
      maxsize: 5242880, // 5MB
      maxFiles: 3,
    })
  ],
  
  // 異常處理
  exceptionHandlers: [
    new winston.transports.File({
      filename: path.join(process.cwd(), 'logs', 'exceptions.log')
    })
  ],
  
  // 未捕獲的 Promise rejection
  rejectionHandlers: [
    new winston.transports.File({
      filename: path.join(process.cwd(), 'logs', 'rejections.log')
    })
  ]
});

// 開發環境下添加控制台輸出
if (process.env.NODE_ENV !== 'production') {
  winstonLogger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    )
  }));
}

// 日誌工具類
export class Logger {
  private static instance: Logger;
  private winston: winston.Logger;

  private constructor() {
    this.winston = winstonLogger;
  }

  public static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  // 錯誤日誌
  error(message: string, error?: Error | any, meta?: any): void {
    this.winston.error(message, {
      error: error?.message || error,
      stack: error?.stack,
      ...meta
    });
  }

  // 警告日誌
  warn(message: string, meta?: any): void {
    this.winston.warn(message, meta);
  }

  // 信息日誌
  info(message: string, meta?: any): void {
    this.winston.info(message, meta);
  }

  // HTTP 請求日誌
  http(message: string, meta?: any): void {
    this.winston.http(message, meta);
  }

  // 調試日誌
  debug(message: string, meta?: any): void {
    this.winston.debug(message, meta);
  }

  // 用戶操作日誌
  userAction(userId: string, action: string, details?: any): void {
    this.winston.info('User Action', {
      userId,
      action,
      details,
      category: 'user_action'
    });
  }

  // 安全事件日誌
  security(event: string, details: any): void {
    this.winston.warn('Security Event', {
      event,
      details,
      category: 'security',
      timestamp: new Date().toISOString()
    });
  }

  // 系統性能日誌
  performance(operation: string, duration: number, meta?: any): void {
    this.winston.info('Performance Metric', {
      operation,
      duration,
      category: 'performance',
      ...meta
    });
  }

  // 業務邏輯日誌
  business(event: string, data: any): void {
    this.winston.info('Business Event', {
      event,
      data,
      category: 'business'
    });
  }
}

// 導出單例實例
export const logger = Logger.getInstance();

// 請求日誌中間件
export const requestLogger = (req: any, res: any, next: any) => {
  const start = Date.now();
  
  // 記錄請求開始
  logger.http('Request Started', {
    method: req.method,
    url: req.url,
    userAgent: req.get('User-Agent'),
    ip: req.ip,
    userId: req.user?.id
  });

  // 監聽響應完成
  res.on('finish', () => {
    const duration = Date.now() - start;
    
    logger.http('Request Completed', {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration,
      userId: req.user?.id
    });

    // 記錄性能指標
    if (duration > 1000) {
      logger.performance('Slow Request', duration, {
        method: req.method,
        url: req.url,
        statusCode: res.statusCode
      });
    }
  });

  next();
};

export default logger;