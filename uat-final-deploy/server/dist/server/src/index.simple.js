"use strict";
// 簡化版本的 server index.ts，用於開發階段
// 當正式依賴項目安裝後，可以替換回完整版本
Object.defineProperty(exports, "__esModule", { value: true });
// 模擬的 Express 應用
const createMockApp = () => {
    return {
        use(...args) {
            console.log('Mock app.use called with:', args.length, 'arguments');
            return this;
        },
        get(path, handler) {
            console.log('Mock app.get called for path:', path);
            return this;
        },
        listen(port, callback) {
            console.log(`Mock server listening on port ${port}`);
            if (callback)
                callback();
            return {
                close: (cb) => {
                    console.log('Mock server closed');
                    if (cb)
                        cb();
                }
            };
        }
    };
};
// 模擬的中介軟體
const mockCors = (options) => {
    console.log('Mock CORS middleware initialized');
    return (req, res, next) => next();
};
const mockHelmet = () => {
    console.log('Mock Helmet middleware initialized');
    return (req, res, next) => next();
};
const mockExpress = {
    json: (options) => {
        console.log('Mock express.json middleware');
        return (req, res, next) => next();
    },
    urlencoded: (options) => {
        console.log('Mock express.urlencoded middleware');
        return (req, res, next) => next();
    }
};
// 載入環境變數（模擬）
const loadEnv = () => {
    console.log('Loading environment variables...');
    // 設定預設環境變數
    if (!process.env.PORT)
        process.env.PORT = '5000';
    if (!process.env.NODE_ENV)
        process.env.NODE_ENV = 'development';
    if (!process.env.CORS_ORIGIN)
        process.env.CORS_ORIGIN = 'http://localhost:3000';
};
loadEnv();
const app = createMockApp();
const PORT = parseInt(process.env.PORT || '5000', 10);
// 中介軟體
app.use(mockHelmet());
app.use(mockCors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
}));
app.use(mockExpress.json({ limit: '10mb' }));
app.use(mockExpress.urlencoded({ extended: true, limit: '10mb' }));
// 基本路由
app.get('/health', (req, res) => {
    console.log('Health check requested');
    const response = {
        status: 'OK',
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        message: 'Mock server is running'
    };
    console.log('Health check response:', response);
    // 模擬 res.json
    if (res && res.json) {
        res.json(response);
    }
});
// API 路由 (模擬)
app.use('/api/auth', (req, res) => {
    console.log('Auth API called');
    const response = { message: 'Mock Auth routes - will be implemented with real dependencies' };
    if (res && res.json) {
        res.json(response);
    }
});
app.use('/api/users', (req, res) => {
    console.log('Users API called');
    const response = { message: 'Mock User routes - will be implemented with real dependencies' };
    if (res && res.json) {
        res.json(response);
    }
});
app.use('/api/search', (req, res) => {
    console.log('Search API called');
    const response = { message: 'Mock Search routes - will be implemented with real dependencies' };
    if (res && res.json) {
        res.json(response);
    }
});
app.use('/api/messages', (req, res) => {
    console.log('Messages API called');
    const response = { message: 'Mock Message routes - will be implemented with real dependencies' };
    if (res && res.json) {
        res.json(response);
    }
});
// 錯誤處理中介軟體
app.use((err, req, res, next) => {
    console.error('Mock error handler:', err);
    const response = {
        success: false,
        message: 'Mock internal server error',
        error: process.env.NODE_ENV === 'development' ? err.message : undefined
    };
    if (res && res.status && res.json) {
        res.status(500).json(response);
    }
});
// 404 處理
app.use('*', (req, res) => {
    console.log('404 handler called for:', req.url || 'unknown path');
    const response = {
        success: false,
        message: 'Route not found'
    };
    if (res && res.status && res.json) {
        res.status(404).json(response);
    }
});
// 模擬資料庫連接測試
const mockTestDatabaseConnection = async () => {
    console.log('Mock database connection test...');
    return true;
};
// 模擬 Redis 初始化
const mockInitRedis = async () => {
    console.log('Mock Redis initialization...');
    return {};
};
// 模擬資料庫遷移
const mockRunMigrations = async () => {
    console.log('Mock database migrations...');
    return true;
};
// 模擬關閉資料庫連接
const mockCloseDatabaseConnections = async () => {
    console.log('Mock database connections closed');
};
// 初始化和啟動伺服器
const startServer = async () => {
    try {
        // 測試資料庫連接
        const dbConnected = await mockTestDatabaseConnection();
        if (!dbConnected) {
            throw new Error('Mock database connection failed');
        }
        // 初始化 Redis
        await mockInitRedis();
        // 執行資料庫遷移
        await mockRunMigrations();
        // 啟動伺服器
        const server = app.listen(PORT, () => {
            console.log(`🚀 Mock Server running on port ${PORT}`);
            console.log(`📱 Environment: ${process.env.NODE_ENV}`);
            console.log(`🔗 Health check: http://localhost:${PORT}/health`);
            console.log('⚠️  This is a mock server. Install dependencies to use the real server.');
        });
        return server;
    }
    catch (error) {
        console.error('❌ Failed to start mock server:', error);
        process.exit(1);
    }
};
// 啟動伺服器
const server = startServer();
// 優雅關閉
process.on('SIGTERM', async () => {
    console.log('SIGTERM received, shutting down mock server gracefully');
    if (server) {
        server.then((s) => {
            s.close(async () => {
                await mockCloseDatabaseConnections();
                console.log('Mock server terminated');
            });
        });
    }
});
process.on('SIGINT', async () => {
    console.log('SIGINT received, shutting down mock server gracefully');
    if (server) {
        server.then((s) => {
            s.close(async () => {
                await mockCloseDatabaseConnections();
                console.log('Mock server terminated');
                process.exit(0);
            });
        });
    }
});
exports.default = app;
//# sourceMappingURL=index.simple.js.map