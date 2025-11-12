/**
 * 生產環境配置
 */
export declare const productionConfig: {
    server: {
        port: number;
        host: string;
        nodeEnv: string;
        trustProxy: boolean;
        security: {
            corsOrigin: string[];
            jwtSecret: string;
            jwtRefreshSecret: string;
            encryptionKey: string;
            hmacSecret: string;
            sessionSecret: string;
        };
        rateLimit: {
            windowMs: number;
            max: number;
            authMax: number;
            apiMax: number;
        };
        limits: {
            jsonLimit: string;
            urlEncodedLimit: string;
            fileUploadLimit: string;
        };
    };
    database: {
        host: string;
        port: number;
        name: string;
        username: string;
        password: string;
        ssl: boolean;
        pool: {
            min: number;
            max: number;
            acquireTimeoutMillis: number;
            createTimeoutMillis: number;
            destroyTimeoutMillis: number;
            idleTimeoutMillis: number;
            reapIntervalMillis: number;
            createRetryIntervalMillis: number;
        };
    };
    redis: {
        url: string;
        host: string;
        port: number;
        password: string;
        db: number;
        connectTimeout: number;
        lazyConnect: boolean;
        maxRetriesPerRequest: number;
        retryDelayOnFailover: number;
        enableReadyCheck: boolean;
        maxMemoryPolicy: string;
    };
    logging: {
        level: string;
        format: string;
        files: {
            error: string;
            combined: string;
            http: string;
            exceptions: string;
            rejections: string;
        };
        rotation: {
            maxSize: string;
            maxFiles: string;
            datePattern: string;
            zippedArchive: boolean;
        };
    };
    cache: {
        memory: {
            maxSize: number;
            defaultTTL: number;
        };
        redis: {
            enabled: boolean;
            defaultTTL: number;
            keyPrefix: string;
        };
    };
    storage: {
        provider: string;
        aws: {
            region: string;
            bucket: string;
            accessKeyId: string;
            secretAccessKey: string;
            cloudFrontDomain: string;
        };
        local: {
            uploadPath: string;
            publicPath: string;
        };
    };
    services: {
        whatsapp: {
            apiUrl: string;
            accessToken: string;
            phoneNumberId: string;
            webhookVerifyToken: string;
        };
        facebook: {
            appId: string;
            appSecret: string;
            graphApiVersion: string;
        };
        ocr: {
            provider: string;
            googleVision: {
                projectId: string;
                keyFilename: string;
            };
        };
        email: {
            provider: string;
            sendgrid: {
                apiKey: string;
                fromEmail: string;
            };
            smtp: {
                host: string;
                port: number;
                secure: boolean;
                username: string;
                password: string;
            };
        };
    };
    monitoring: {
        enabled: boolean;
        healthCheck: {
            interval: number;
            timeout: number;
        };
        performance: {
            slowQueryThreshold: number;
            memoryThreshold: number;
            cpuThreshold: number;
        };
        alerts: {
            errorRateThreshold: number;
            responseTimeThreshold: number;
            memoryUsageThreshold: number;
        };
    };
    features: {
        enableRegistration: boolean;
        enableFileUpload: boolean;
        enableMessaging: boolean;
        enableSearch: boolean;
        enableOCR: boolean;
        experimental: {
            enableAIMatching: boolean;
            enableRealTimeNotifications: boolean;
        };
    };
};
/**
 * 驗證必要的環境變數
 */
export declare function validateEnvironment(): {
    valid: boolean;
    errors: string[];
};
/**
 * 獲取資料庫連接字串
 */
export declare function getDatabaseUrl(): string;
/**
 * 獲取 Redis 連接字串
 */
export declare function getRedisUrl(): string;
export default productionConfig;
//# sourceMappingURL=production.d.ts.map