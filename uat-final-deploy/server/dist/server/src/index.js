"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const dotenv_1 = require("dotenv");
const path_1 = __importDefault(require("path"));
const database_1 = require("./config/database");
// 載入環境變數
(0, dotenv_1.config)({ path: path_1.default.resolve(__dirname, '../../.env.uat') });
const app = (0, express_1.default)();
const PORT = parseInt(process.env.PORT || '3001', 10);
// 基本中間件
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
}));
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '10mb' }));
// 健康檢查端點
app.get('/api/health', (_req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        environment: process.env.NODE_ENV || 'uat',
        uptime: process.uptime(),
        memory: process.memoryUsage()
    });
});
app.get('/api/health/database', (_req, res) => {
    res.json({
        status: 'OK',
        database: 'connected',
        message: 'Database connection simulated for UAT'
    });
});
app.get('/api/health/redis', (_req, res) => {
    res.json({
        status: 'OK',
        redis: 'connected',
        message: 'Redis connection simulated for UAT'
    });
});
// 測試數據庫端點
app.get('/api/test/users', async (_req, res) => {
    try {
        const result = await database_1.db.query('SELECT phone_number, user_type, is_verified FROM users LIMIT 10');
        res.json({
            success: true,
            data: result.rows,
            count: result.rowCount
        });
    }
    catch (error) {
        console.error('Database query error:', error);
        res.status(500).json({
            success: false,
            message: 'Database query failed',
            error: error.message
        });
    }
});
app.get('/api/test/tables', async (_req, res) => {
    try {
        const result = await database_1.db.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
        res.json({
            success: true,
            tables: result.rows.map((row) => row.table_name),
            count: result.rowCount
        });
    }
    catch (error) {
        console.error('Database query error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch tables',
            error: error.message
        });
    }
});
// 模擬 API 端點
app.get('/api/auth/status', (_req, res) => {
    res.json({
        success: true,
        message: 'Auth service is running',
        authenticated: false
    });
});
app.get('/api/search/helpers', (_req, res) => {
    res.json({
        success: true,
        data: [],
        message: 'Search service is running'
    });
});
app.get('/api/profiles/me', (_req, res) => {
    res.json({
        success: true,
        data: null,
        message: 'Profile service is running'
    });
});
app.get('/api/messages', (_req, res) => {
    res.json({
        success: true,
        data: [],
        message: 'Message service is running'
    });
});
// 靜態文件服務
if (process.env.NODE_ENV === 'uat') {
    const clientBuildPath = path_1.default.join(__dirname, '../../client/build');
    // 檢查前端構建是否存在
    const fs = require('fs');
    if (fs.existsSync(clientBuildPath)) {
        app.use(express_1.default.static(clientBuildPath));
        app.get('*', (_req, res) => {
            const indexPath = path_1.default.join(clientBuildPath, 'index.html');
            if (fs.existsSync(indexPath)) {
                res.sendFile(indexPath);
            }
            else {
                res.status(404).json({
                    success: false,
                    message: 'Frontend not built. Please run: cd client && npm run build'
                });
            }
        });
    }
    else {
        console.log('⚠️  Frontend build not found. API-only mode.');
    }
}
// 錯誤處理
app.use((err, _req, res, _next) => {
    console.error('Error:', err);
    res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});
// 404 處理
app.use('*', (_req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
});
// 啟動服務器
const server = app.listen(PORT, () => {
    console.log(`🚀 UAT Server running on port ${PORT}`);
    console.log(`📱 Environment: ${process.env.NODE_ENV}`);
    console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);
    console.log(`🌐 Frontend: http://localhost:${PORT}`);
});
// 優雅關閉
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully');
    server.close(() => {
        console.log('Server terminated');
    });
});
process.on('SIGINT', () => {
    console.log('SIGINT received, shutting down gracefully');
    server.close(() => {
        console.log('Server terminated');
        process.exit(0);
    });
});
exports.default = app;
//# sourceMappingURL=index.js.map