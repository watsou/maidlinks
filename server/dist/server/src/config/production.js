"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.productionConfig = void 0;
exports.validateEnvironment = validateEnvironment;
exports.getDatabaseUrl = getDatabaseUrl;
exports.getRedisUrl = getRedisUrl;
const dotenv_1 = require("dotenv");
const path_1 = __importDefault(require("path"));
// 載入環境變數
(0, dotenv_1.config)();
/**
 * 生產環境配置
 */
exports.productionConfig = {
    // 伺服器配置
    server: {
        port: parseInt(process.env.PORT || '5000', 10),
        host: process.env.HOST || '0.0.0.0',
        nodeEnv: process.env.NODE_ENV || 'production',
        trustProxy: true,
        // 安全配置
        security: {
            corsOrigin: process.env.CORS_ORIGIN?.split(',') || [],
            jwtSecret: process.env.JWT_SECRET || '',
            jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || '',
            encryptionKey: process.env.ENCRYPTION_KEY || '',
            hmacSecret: process.env.HMAC_SECRET || '',
            sessionSecret: process.env.SESSION_SECRET || '',
        },
        // 速率限制
        rateLimit: {
            windowMs: 15 * 60 * 1000, // 15 分鐘
            max: 1000, // 每個 IP 最多 1000 個請求
            authMax: 5, // 認證相關最多 5 次
            apiMax: 100, // API 請求最多 100 次
        },
        // 請求大小限制
        limits: {
            jsonLimit: '10mb',
            urlEncodedLimit: '10mb',
            fileUploadLimit: '50mb',
        }
    },
    // 資料庫配置
    database: {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432', 10),
        name: process.env.DB_NAME || 'domestic_helper_platform',
        username: process.env.DB_USERNAME || '',
        password: process.env.DB_PASSWORD || '',
        ssl: process.env.DB_SSL === 'true',
        // 連接池配置
        pool: {
            min: parseInt(process.env.DB_POOL_MIN || '2', 10),
            max: parseInt(process.env.DB_POOL_MAX || '20', 10),
            acquireTimeoutMillis: 60000,
            createTimeoutMillis: 30000,
            destroyTimeoutMillis: 5000,
            idleTimeoutMillis: 30000,
            reapIntervalMillis: 1000,
            createRetryIntervalMillis: 200,
        }
    },
    // Redis 配置
    redis: {
        url: process.env.REDIS_URL || 'redis://localhost:6379',
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379', 10),
        password: process.env.REDIS_PASSWORD || '',
        db: parseInt(process.env.REDIS_DB || '0', 10),
        // 連接配置
        connectTimeout: 10000,
        lazyConnect: true,
        maxRetriesPerRequest: 3,
        retryDelayOnFailover: 100,
        enableReadyCheck: false,
        maxMemoryPolicy: 'allkeys-lru',
    },
    // 日誌配置
    logging: {
        level: process.env.LOG_LEVEL || 'info',
        format: 'json',
        // 檔案配置
        files: {
            error: path_1.default.join(process.cwd(), 'logs', 'error.log'),
            combined: path_1.default.join(process.cwd(), 'logs', 'combined.log'),
            http: path_1.default.join(process.cwd(), 'logs', 'http.log'),
            exceptions: path_1.default.join(process.cwd(), 'logs', 'exceptions.log'),
            rejections: path_1.default.join(process.cwd(), 'logs', 'rejections.log'),
        },
        // 檔案輪轉配置
        rotation: {
            maxSize: '20m',
            maxFiles: '14d',
            datePattern: 'YYYY-MM-DD',
            zippedArchive: true,
        }
    },
    // 快取配置
    cache: {
        memory: {
            maxSize: 1000,
            defaultTTL: 300000, // 5 分鐘
        },
        redis: {
            enabled: process.env.REDIS_CACHE_ENABLED === 'true',
            defaultTTL: 3600, // 1 小時
            keyPrefix: 'dhp:',
        }
    },
    // 檔案儲存配置
    storage: {
        provider: process.env.STORAGE_PROVIDER || 'aws-s3',
        aws: {
            region: process.env.AWS_REGION || 'ap-southeast-1',
            bucket: process.env.AWS_S3_BUCKET || '',
            accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
            // CDN 配置
            cloudFrontDomain: process.env.AWS_CLOUDFRONT_DOMAIN || '',
        },
        local: {
            uploadPath: path_1.default.join(process.cwd(), 'uploads'),
            publicPath: '/uploads',
        }
    },
    // 外部服務配置
    services: {
        whatsapp: {
            apiUrl: process.env.WHATSAPP_API_URL || '',
            accessToken: process.env.WHATSAPP_ACCESS_TOKEN || '',
            phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
            webhookVerifyToken: process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || '',
        },
        facebook: {
            appId: process.env.FACEBOOK_APP_ID || '',
            appSecret: process.env.FACEBOOK_APP_SECRET || '',
            graphApiVersion: process.env.FACEBOOK_GRAPH_API_VERSION || 'v18.0',
        },
        ocr: {
            provider: process.env.OCR_PROVIDER || 'google-vision',
            googleVision: {
                projectId: process.env.GOOGLE_CLOUD_PROJECT_ID || '',
                keyFilename: process.env.GOOGLE_CLOUD_KEY_FILE || '',
            },
        },
        email: {
            provider: process.env.EMAIL_PROVIDER || 'sendgrid',
            sendgrid: {
                apiKey: process.env.SENDGRID_API_KEY || '',
                fromEmail: process.env.SENDGRID_FROM_EMAIL || '',
            },
            smtp: {
                host: process.env.SMTP_HOST || '',
                port: parseInt(process.env.SMTP_PORT || '587', 10),
                secure: process.env.SMTP_SECURE === 'true',
                username: process.env.SMTP_USERNAME || '',
                password: process.env.SMTP_PASSWORD || '',
            }
        }
    },
    // 監控配置
    monitoring: {
        enabled: process.env.MONITORING_ENABLED === 'true',
        // 健康檢查
        healthCheck: {
            interval: 30000, // 30 秒
            timeout: 5000, // 5 秒
        },
        // 性能監控
        performance: {
            slowQueryThreshold: 1000, // 1 秒
            memoryThreshold: 500, // 500MB
            cpuThreshold: 80, // 80%
        },
        // 警報配置
        alerts: {
            errorRateThreshold: 0.05, // 5%
            responseTimeThreshold: 2000, // 2 秒
            memoryUsageThreshold: 0.8, // 80%
        }
    },
    // 功能開關
    features: {
        enableRegistration: process.env.ENABLE_REGISTRATION !== 'false',
        enableFileUpload: process.env.ENABLE_FILE_UPLOAD !== 'false',
        enableMessaging: process.env.ENABLE_MESSAGING !== 'false',
        enableSearch: process.env.ENABLE_SEARCH !== 'false',
        enableOCR: process.env.ENABLE_OCR !== 'false',
        // 實驗性功能
        experimental: {
            enableAIMatching: process.env.ENABLE_AI_MATCHING === 'true',
            enableRealTimeNotifications: process.env.ENABLE_REALTIME_NOTIFICATIONS === 'true',
        }
    }
};
/**
 * 驗證必要的環境變數
 */
function validateEnvironment() {
    const errors = [];
    const required = [
        'JWT_SECRET',
        'JWT_REFRESH_SECRET',
        'ENCRYPTION_KEY',
        'DB_HOST',
        'DB_NAME',
        'DB_USERNAME',
        'DB_PASSWORD'
    ];
    for (const key of required) {
        if (!process.env[key]) {
            errors.push(`Missing required environment variable: ${key}`);
        }
    }
    // 檢查 JWT 密鑰長度
    if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
        errors.push('JWT_SECRET must be at least 32 characters long');
    }
    if (process.env.JWT_REFRESH_SECRET && process.env.JWT_REFRESH_SECRET.length < 32) {
        errors.push('JWT_REFRESH_SECRET must be at least 32 characters long');
    }
    // 檢查加密密鑰長度
    if (process.env.ENCRYPTION_KEY && process.env.ENCRYPTION_KEY.length < 32) {
        errors.push('ENCRYPTION_KEY must be at least 32 characters long');
    }
    return {
        valid: errors.length === 0,
        errors
    };
}
/**
 * 獲取資料庫連接字串
 */
function getDatabaseUrl() {
    const config = exports.productionConfig.database;
    const sslParam = config.ssl ? '?sslmode=require' : '';
    return `postgresql://${config.username}:${config.password}@${config.host}:${config.port}/${config.name}${sslParam}`;
}
/**
 * 獲取 Redis 連接字串
 */
function getRedisUrl() {
    const config = exports.productionConfig.redis;
    if (config.url) {
        return config.url;
    }
    const auth = config.password ? `:${config.password}@` : '';
    return `redis://${auth}${config.host}:${config.port}/${config.db}`;
}
exports.default = exports.productionConfig;
//# sourceMappingURL=production.js.map