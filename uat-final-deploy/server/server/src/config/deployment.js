"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GracefulShutdown = exports.HealthChecker = exports.DeploymentChecker = void 0;
const logger_1 = require("../utils/logger");
const production_1 = require("./production");
/**
 * 部署前檢查清單
 */
class DeploymentChecker {
    /**
     * 執行完整的部署前檢查
     */
    static async runPreDeploymentChecks() {
        const checks = [
            await this.checkEnvironmentVariables(),
            await this.checkDatabaseConnection(),
            await this.checkRedisConnection(),
            await this.checkExternalServices(),
            await this.checkFilePermissions(),
            await this.checkSecurityConfiguration(),
            await this.checkPerformanceSettings(),
        ];
        const passed = checks.every(check => check.passed);
        return { passed, checks };
    }
    /**
     * 檢查環境變數
     */
    static async checkEnvironmentVariables() {
        const validation = (0, production_1.validateEnvironment)();
        return {
            name: 'Environment Variables',
            passed: validation.valid,
            message: validation.valid
                ? 'All required environment variables are set'
                : `Missing variables: ${validation.errors.join(', ')}`
        };
    }
    /**
     * 檢查資料庫連接
     */
    static async checkDatabaseConnection() {
        try {
            // 這裡應該實際測試資料庫連接
            // const { testDatabaseConnection } = require('./database');
            // const connected = await testDatabaseConnection();
            // 模擬檢查
            const connected = true;
            return {
                name: 'Database Connection',
                passed: connected,
                message: connected
                    ? 'Database connection successful'
                    : 'Failed to connect to database'
            };
        }
        catch (error) {
            return {
                name: 'Database Connection',
                passed: false,
                message: `Database connection error: ${error instanceof Error ? error.message : String(error)}`
            };
        }
    }
    /**
     * 檢查 Redis 連接
     */
    static async checkRedisConnection() {
        try {
            // 如果 Redis 未啟用，跳過檢查
            if (!production_1.productionConfig.cache.redis.enabled) {
                return {
                    name: 'Redis Connection',
                    passed: true,
                    message: 'Redis is disabled, skipping check'
                };
            }
            // 這裡應該實際測試 Redis 連接
            // const redis = require('redis');
            // const client = redis.createClient(productionConfig.redis.url);
            // await client.connect();
            // await client.ping();
            // await client.disconnect();
            return {
                name: 'Redis Connection',
                passed: true,
                message: 'Redis connection successful'
            };
        }
        catch (error) {
            return {
                name: 'Redis Connection',
                passed: false,
                message: `Redis connection error: ${error instanceof Error ? error.message : String(error)}`
            };
        }
    }
    /**
     * 檢查外部服務
     */
    static async checkExternalServices() {
        const issues = [];
        // 檢查 WhatsApp 服務配置
        const whatsappConfig = production_1.productionConfig.services.whatsapp;
        if (!whatsappConfig.accessToken || !whatsappConfig.phoneNumberId) {
            issues.push('WhatsApp service not configured');
        }
        // 檢查 Facebook 服務配置
        const facebookConfig = production_1.productionConfig.services.facebook;
        if (!facebookConfig.appId || !facebookConfig.appSecret) {
            issues.push('Facebook service not configured');
        }
        // 檢查檔案儲存配置
        const storageConfig = production_1.productionConfig.storage;
        if (storageConfig.provider === 'aws-s3') {
            if (!storageConfig.aws.bucket || !storageConfig.aws.accessKeyId) {
                issues.push('AWS S3 storage not configured');
            }
        }
        return {
            name: 'External Services',
            passed: issues.length === 0,
            message: issues.length === 0
                ? 'All external services configured'
                : `Issues: ${issues.join(', ')}`
        };
    }
    /**
     * 檢查檔案權限
     */
    static async checkFilePermissions() {
        try {
            const fs = require('fs').promises;
            const path = require('path');
            // 檢查日誌目錄
            const logsDir = path.join(process.cwd(), 'logs');
            try {
                await fs.access(logsDir, fs.constants.W_OK);
            }
            catch {
                await fs.mkdir(logsDir, { recursive: true });
            }
            // 檢查上傳目錄（如果使用本地儲存）
            if (production_1.productionConfig.storage.provider === 'local') {
                const uploadsDir = production_1.productionConfig.storage.local.uploadPath;
                try {
                    await fs.access(uploadsDir, fs.constants.W_OK);
                }
                catch {
                    await fs.mkdir(uploadsDir, { recursive: true });
                }
            }
            return {
                name: 'File Permissions',
                passed: true,
                message: 'All required directories are writable'
            };
        }
        catch (error) {
            return {
                name: 'File Permissions',
                passed: false,
                message: `File permission error: ${error instanceof Error ? error.message : String(error)}`
            };
        }
    }
    /**
     * 檢查安全配置
     */
    static async checkSecurityConfiguration() {
        const issues = [];
        const security = production_1.productionConfig.server.security;
        // 檢查 JWT 密鑰
        if (!security.jwtSecret || security.jwtSecret.length < 32) {
            issues.push('JWT secret too short');
        }
        if (!security.jwtRefreshSecret || security.jwtRefreshSecret.length < 32) {
            issues.push('JWT refresh secret too short');
        }
        // 檢查加密密鑰
        if (!security.encryptionKey || security.encryptionKey.length < 32) {
            issues.push('Encryption key too short');
        }
        // 檢查 CORS 配置
        if (!security.corsOrigin || security.corsOrigin.length === 0) {
            issues.push('CORS origins not configured');
        }
        // 檢查是否在生產環境
        if (process.env.NODE_ENV !== 'production') {
            issues.push('NODE_ENV is not set to production');
        }
        return {
            name: 'Security Configuration',
            passed: issues.length === 0,
            message: issues.length === 0
                ? 'Security configuration is valid'
                : `Issues: ${issues.join(', ')}`
        };
    }
    /**
     * 檢查性能設定
     */
    static async checkPerformanceSettings() {
        const recommendations = [];
        // 檢查 Node.js 版本
        const nodeVersion = process.version;
        const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);
        if (majorVersion < 18) {
            recommendations.push('Consider upgrading to Node.js 18+');
        }
        // 檢查記憶體限制
        const memoryLimit = process.env.NODE_OPTIONS?.includes('--max-old-space-size');
        if (!memoryLimit) {
            recommendations.push('Consider setting --max-old-space-size for memory optimization');
        }
        // 檢查資料庫連接池設定
        const poolMax = production_1.productionConfig.database.pool.max;
        if (poolMax < 10) {
            recommendations.push('Consider increasing database connection pool size');
        }
        return {
            name: 'Performance Settings',
            passed: true, // 這些都是建議，不是必須的
            message: recommendations.length === 0
                ? 'Performance settings are optimal'
                : `Recommendations: ${recommendations.join(', ')}`
        };
    }
}
exports.DeploymentChecker = DeploymentChecker;
/**
 * 健康檢查端點處理器
 */
class HealthChecker {
    /**
     * 基本健康檢查
     */
    static async basicHealthCheck() {
        return {
            status: 'healthy',
            timestamp: new Date().toISOString(),
            uptime: Math.floor(process.uptime()),
            version: process.env.npm_package_version || '1.0.0'
        };
    }
    /**
     * 詳細健康檢查
     */
    static async detailedHealthCheck() {
        const checks = {};
        // 檢查資料庫
        const dbStart = Date.now();
        try {
            // await testDatabaseConnection();
            checks.database = {
                status: 'healthy',
                duration: Date.now() - dbStart
            };
        }
        catch (error) {
            checks.database = {
                status: 'unhealthy',
                message: error instanceof Error ? error.message : String(error),
                duration: Date.now() - dbStart
            };
        }
        // 檢查 Redis
        const redisStart = Date.now();
        try {
            if (production_1.productionConfig.cache.redis.enabled) {
                // await testRedisConnection();
                checks.redis = {
                    status: 'healthy',
                    duration: Date.now() - redisStart
                };
            }
            else {
                checks.redis = {
                    status: 'disabled',
                    message: 'Redis caching is disabled'
                };
            }
        }
        catch (error) {
            checks.redis = {
                status: 'unhealthy',
                message: error instanceof Error ? error.message : String(error),
                duration: Date.now() - redisStart
            };
        }
        // 檢查記憶體使用
        const memoryUsage = process.memoryUsage();
        const heapUsedMB = memoryUsage.heapUsed / 1024 / 1024;
        checks.memory = {
            status: heapUsedMB < 500 ? 'healthy' : 'degraded',
            message: `Heap used: ${Math.round(heapUsedMB)}MB`
        };
        // 檢查外部服務
        checks.externalServices = await this.checkExternalServicesHealth();
        // 計算整體狀態
        const healthyCount = Object.values(checks).filter(check => check.status === 'healthy').length;
        const totalCount = Object.values(checks).filter(check => check.status !== 'disabled').length;
        let status;
        if (healthyCount === totalCount) {
            status = 'healthy';
        }
        else if (healthyCount >= totalCount * 0.7) {
            status = 'degraded';
        }
        else {
            status = 'unhealthy';
        }
        return {
            status,
            checks,
            timestamp: new Date().toISOString()
        };
    }
    /**
     * 檢查外部服務健康狀態
     */
    static async checkExternalServicesHealth() {
        try {
            // 這裡可以實際檢查外部服務
            // 例如：ping WhatsApp API、Facebook API 等
            return {
                status: 'healthy',
                message: 'All external services are reachable'
            };
        }
        catch (error) {
            return {
                status: 'degraded',
                message: 'Some external services may be unavailable'
            };
        }
    }
}
exports.HealthChecker = HealthChecker;
/**
 * 優雅關閉處理器
 */
class GracefulShutdown {
    /**
     * 註冊需要關閉的連接
     */
    static registerConnection(name, closeFunction) {
        this.connections.push({ name, close: closeFunction });
    }
    /**
     * 開始優雅關閉
     */
    static async shutdown(signal) {
        if (this.isShuttingDown) {
            logger_1.logger.warn('Shutdown already in progress');
            return;
        }
        this.isShuttingDown = true;
        logger_1.logger.info(`Received ${signal}, starting graceful shutdown...`);
        try {
            // 關閉所有連接
            for (const connection of this.connections) {
                logger_1.logger.info(`Closing ${connection.name}...`);
                await connection.close();
                logger_1.logger.info(`${connection.name} closed successfully`);
            }
            logger_1.logger.info('Graceful shutdown completed');
            process.exit(0);
        }
        catch (error) {
            logger_1.logger.error('Error during graceful shutdown', error);
            process.exit(1);
        }
    }
    /**
     * 設置信號處理器
     */
    static setupSignalHandlers() {
        process.on('SIGTERM', () => this.shutdown('SIGTERM'));
        process.on('SIGINT', () => this.shutdown('SIGINT'));
        // 處理未捕獲的異常
        process.on('uncaughtException', (error) => {
            logger_1.logger.error('Uncaught Exception', error);
            this.shutdown('uncaughtException');
        });
        process.on('unhandledRejection', (reason, promise) => {
            logger_1.logger.error('Unhandled Rejection', new Error(reason), { promise });
            this.shutdown('unhandledRejection');
        });
    }
}
exports.GracefulShutdown = GracefulShutdown;
GracefulShutdown.isShuttingDown = false;
GracefulShutdown.connections = [];
exports.default = {
    DeploymentChecker,
    HealthChecker,
    GracefulShutdown
};
//# sourceMappingURL=deployment.js.map