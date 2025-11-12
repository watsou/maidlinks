"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const compression_1 = __importDefault(require("compression"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const dotenv_1 = require("dotenv");
const path_1 = __importDefault(require("path"));
// 導入自定義模組
const logger_1 = require("./utils/logger");
const errorHandler_1 = require("./middleware/errorHandler");
const monitoring_1 = require("./utils/monitoring");
const database_1 = require("./config/database");
// 導入路由
const health_1 = __importDefault(require("./routes/health"));
const auth_1 = __importDefault(require("./routes/auth"));
const profiles_1 = __importDefault(require("./routes/profiles"));
const search_1 = __importDefault(require("./routes/search"));
const messages_1 = __importDefault(require("./routes/messages"));
const files_1 = __importDefault(require("./routes/files"));
const admin_1 = __importDefault(require("./routes/admin"));
// 導入服務
const ReportSchedulerService_1 = require("./services/ReportSchedulerService");
// 載入環境變數
(0, dotenv_1.config)();
// 設置未捕獲異常處理
(0, errorHandler_1.handleUncaughtException)();
(0, errorHandler_1.handleUnhandledRejection)();
const app = (0, express_1.default)();
const PORT = parseInt(process.env.PORT || '5000', 10);
// 信任代理（用於正確獲取客戶端 IP）
app.set('trust proxy', 1);
// 安全中間件
app.use((0, helmet_1.default)());
// CORS 配置
app.use((0, cors_1.default)({
    origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));
// 壓縮中間件
app.use((0, compression_1.default)());
// 全域速率限制
const globalRateLimit = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000, // 15 分鐘
    max: 1000, // 每個 IP 最多 1000 個請求
    message: {
        success: false,
        message: '請求過於頻繁，請稍後再試',
        errorCode: 'RATE_LIMIT_EXCEEDED'
    },
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        logger_1.logger.security('Global Rate Limit Exceeded', {
            ip: req.ip,
            userAgent: req.get('User-Agent')
        });
        res.status(429).json({
            success: false,
            message: '請求過於頻繁，請稍後再試',
            errorCode: 'RATE_LIMIT_EXCEEDED'
        });
    }
});
app.use(globalRateLimit);
// 請求解析中間件
app.use(express_1.default.json({
    limit: '10mb',
    verify: (req, res, buf) => {
        // 驗證 JSON 格式
        try {
            JSON.parse(buf.toString());
        }
        catch (error) {
            logger_1.logger.warn('Invalid JSON received', {
                ip: req.ip,
                url: req.url,
                error: error.message
            });
            throw new Error('Invalid JSON format');
        }
    }
}));
app.use(express_1.default.urlencoded({
    extended: true,
    limit: '10mb'
}));
// 請求日誌中間件
app.use(logger_1.requestLogger);
// 健康檢查端點
app.get('/health', async (req, res) => {
    try {
        const health = monitoring_1.systemMonitor.getHealthStatus();
        // 檢查資料庫連接
        const dbHealthy = await (0, database_1.testDatabaseConnection)();
        health.checks.database = dbHealthy;
        // 更新整體狀態
        const healthyChecks = Object.values(health.checks).filter(Boolean).length;
        const totalChecks = Object.keys(health.checks).length;
        if (healthyChecks === totalChecks) {
            health.status = 'healthy';
        }
        else if (healthyChecks >= totalChecks * 0.7) {
            health.status = 'degraded';
        }
        else {
            health.status = 'unhealthy';
        }
        const statusCode = health.status === 'healthy' ? 200 :
            health.status === 'degraded' ? 200 : 503;
        res.status(statusCode).json({
            success: health.status !== 'unhealthy',
            status: health.status,
            timestamp: new Date().toISOString(),
            version: process.env.npm_package_version || '1.0.0',
            environment: process.env.NODE_ENV || 'development',
            uptime: Math.floor(process.uptime()),
            checks: health.checks,
            metrics: health.metrics
        });
    }
    catch (error) {
        logger_1.logger.error('Health check failed', error);
        res.status(503).json({
            success: false,
            status: 'unhealthy',
            timestamp: new Date().toISOString(),
            message: '健康檢查失敗'
        });
    }
});
// 系統指標端點（僅開發環境）
if (process.env.NODE_ENV === 'development') {
    app.get('/metrics', (req, res) => {
        const metrics = monitoring_1.systemMonitor.getMetrics();
        res.json({
            success: true,
            metrics,
            timestamp: new Date().toISOString()
        });
    });
}
// API 路由
app.use('/api/health', health_1.default);
app.use('/api/auth', auth_1.default);
app.use('/api/profiles', profiles_1.default);
app.use('/api/search', search_1.default);
app.use('/api/messages', messages_1.default);
app.use('/api/files', files_1.default);
app.use('/api/admin', admin_1.default);
// 靜態檔案服務（生產環境）
if (process.env.NODE_ENV === 'production') {
    app.use(express_1.default.static(path_1.default.join(__dirname, '../../client/build')));
    app.get('*', (req, res) => {
        res.sendFile(path_1.default.join(__dirname, '../../client/build/index.html'));
    });
}
// 404 處理
app.use(errorHandler_1.notFoundHandler);
// 全域錯誤處理
app.use(errorHandler_1.globalErrorHandler);
// 伺服器啟動函數
const startServer = async () => {
    try {
        logger_1.logger.info('Starting server initialization...');
        // 測試資料庫連接
        logger_1.logger.info('Testing database connection...');
        const dbConnected = await (0, database_1.testDatabaseConnection)();
        if (!dbConnected) {
            throw new Error('Database connection failed');
        }
        logger_1.logger.info('Database connection successful');
        // 啟動系統監控
        logger_1.logger.info('Initializing system monitoring...');
        // 定期檢查系統警報
        setInterval(() => {
            monitoring_1.AlertSystem.checkThresholds();
        }, 60000); // 每分鐘檢查一次
        // 初始化報表排程服務
        logger_1.logger.info('Initializing report scheduler service...');
        await ReportSchedulerService_1.ReportSchedulerService.initialize();
        logger_1.logger.info('Report scheduler service initialized');
        // 啟動伺服器
        const server = app.listen(PORT, () => {
            logger_1.logger.info('Server started successfully', {
                port: PORT,
                environment: process.env.NODE_ENV || 'development',
                nodeVersion: process.version,
                pid: process.pid
            });
            console.log(`🚀 Server running on port ${PORT}`);
            console.log(`📱 Environment: ${process.env.NODE_ENV || 'development'}`);
            console.log(`🔗 Health check: http://localhost:${PORT}/health`);
            if (process.env.NODE_ENV === 'development') {
                console.log(`📊 Metrics: http://localhost:${PORT}/metrics`);
            }
        });
        // 優雅關閉處理
        const gracefulShutdown = (signal) => {
            logger_1.logger.info(`${signal} received, starting graceful shutdown...`);
            server.close(async () => {
                logger_1.logger.info('HTTP server closed');
                try {
                    // 停止所有排程任務
                    ReportSchedulerService_1.ReportSchedulerService.stopAllSchedules();
                    logger_1.logger.info('Report scheduler stopped');
                    // 關閉資料庫連接
                    // await closeDatabaseConnections();
                    logger_1.logger.info('Database connections closed');
                    logger_1.logger.info('Graceful shutdown completed');
                    process.exit(0);
                }
                catch (error) {
                    logger_1.logger.error('Error during graceful shutdown', error);
                    process.exit(1);
                }
            });
            // 強制關閉超時
            setTimeout(() => {
                logger_1.logger.error('Forced shutdown due to timeout');
                process.exit(1);
            }, 30000); // 30 秒超時
        };
        // 註冊關閉信號處理器
        process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
        process.on('SIGINT', () => gracefulShutdown('SIGINT'));
        // 監控錯誤率
        setInterval(() => {
            errorHandler_1.ErrorMonitor.recordError();
        }, 60000);
    }
    catch (error) {
        logger_1.logger.error('Failed to start server', error);
        process.exit(1);
    }
};
// 啟動伺服器
if (require.main === module) {
    startServer();
}
exports.default = app;
//# sourceMappingURL=index.enhanced.js.map