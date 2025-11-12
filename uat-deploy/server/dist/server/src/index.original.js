"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const dotenv_1 = __importDefault(require("dotenv"));
const http_1 = require("http");
const database_1 = require("./config/database");
const migrate_1 = require("./database/migrate");
// 載入環境變數
dotenv_1.default.config();
const app = (0, express_1.default)();
const server = (0, http_1.createServer)(app);
const PORT = parseInt(process.env.PORT || '5000', 10);
// 中介軟體
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
}));
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '10mb' }));
// 基本路由
app.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
});
// API 路由 (稍後實作)
app.use('/api/auth', (req, res) => {
    res.json({ message: 'Auth routes will be implemented here' });
});
app.use('/api/users', (req, res) => {
    res.json({ message: 'User routes will be implemented here' });
});
app.use('/api/search', (req, res) => {
    res.json({ message: 'Search routes will be implemented here' });
});
app.use('/api/messages', (req, res) => {
    res.json({ message: 'Message routes will be implemented here' });
});
// 錯誤處理中介軟體
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});
// 404 處理
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
});
// 初始化資料庫和啟動伺服器
const startServer = async () => {
    try {
        // 測試資料庫連接
        const dbConnected = await (0, database_1.testDatabaseConnection)();
        if (!dbConnected) {
            throw new Error('Database connection failed');
        }
        // 初始化 Redis
        await (0, database_1.initRedis)();
        // 執行資料庫遷移
        await (0, migrate_1.runMigrations)();
        // 啟動伺服器
        server.listen(PORT, () => {
            console.log(`🚀 Server running on port ${PORT}`);
            console.log(`📱 Environment: ${process.env.NODE_ENV}`);
            console.log(`🔗 Health check: http://localhost:${PORT}/health`);
        });
    }
    catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
};
startServer();
// 優雅關閉
process.on('SIGTERM', async () => {
    console.log('SIGTERM received, shutting down gracefully');
    server.close(async () => {
        await (0, database_1.closeDatabaseConnections)();
        console.log('Process terminated');
    });
});
process.on('SIGINT', async () => {
    console.log('SIGINT received, shutting down gracefully');
    server.close(async () => {
        await (0, database_1.closeDatabaseConnections)();
        console.log('Process terminated');
        process.exit(0);
    });
});
exports.default = app;
//# sourceMappingURL=index.original.js.map