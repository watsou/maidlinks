"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
const http_1 = require("http");
// 路由導入
const auth_1 = __importDefault(require("./routes/auth"));
const files_1 = __importDefault(require("./routes/files"));
const ocr_1 = __importDefault(require("./routes/ocr"));
const storage_1 = __importDefault(require("./routes/storage"));
const profiles_1 = __importDefault(require("./routes/profiles"));
const search_1 = __importDefault(require("./routes/search"));
const messages_1 = __importDefault(require("./routes/messages"));
const subscriptions_1 = __importDefault(require("./routes/subscriptions"));
const contacts_1 = __importDefault(require("./routes/contacts"));
const systemSettings_1 = __importDefault(require("./routes/systemSettings"));
// 服務導入
const ScheduledTaskService_1 = __importDefault(require("./services/ScheduledTaskService"));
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
// 靜態檔案服務（用於本地儲存）
const uploadDir = process.env.UPLOAD_DIR || 'uploads';
app.use('/uploads', express_1.default.static(path_1.default.resolve(uploadDir)));
// 基本路由
app.get('/health', (_req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        features: {
            fileUpload: true,
            ocr: true,
            cloudStorage: !!process.env.AWS_ACCESS_KEY_ID,
            storageProvider: process.env.STORAGE_PROVIDER || 'local'
        }
    });
});
// API 路由
app.use('/api/auth', auth_1.default);
app.use('/api/files', files_1.default);
app.use('/api/ocr', ocr_1.default);
app.use('/api/storage', storage_1.default);
app.use('/api/profiles', profiles_1.default);
app.use('/api/search', search_1.default);
app.use('/api/messages', messages_1.default);
app.use('/api/subscriptions', subscriptions_1.default);
app.use('/api/contacts', contacts_1.default);
app.use('/api/system-settings', systemSettings_1.default);
// 用戶相關路由（稍後實作）
app.use('/api/users', (_req, res) => {
    res.json({
        message: 'User routes - 包含個人檔案管理、照片管理等功能',
        endpoints: [
            'GET /api/users/:id/profile',
            'PUT /api/users/:id/profile',
            'GET /api/users/:id/photos',
            'POST /api/users/:id/photos',
            'DELETE /api/users/:id/photos/:photoId',
            'PUT /api/users/profile-photo'
        ]
    });
});
// 搜尋路由已實作
// 訊息相關路由已實作
// API 文件路由
app.get('/api/docs', (_req, res) => {
    res.json({
        title: '外傭中介平台 API 文件',
        version: '1.0.0',
        description: '提供檔案上傳、OCR 文件驗證、雲端儲存管理等功能',
        endpoints: {
            files: {
                'POST /api/files/photos': '上傳照片（支援多張）',
                'POST /api/files/documents': '上傳文件',
                'GET /api/files/photo/:filename': '獲取照片',
                'GET /api/files/document/:filename': '獲取文件',
                'DELETE /api/files/photo/:filename': '刪除照片',
                'DELETE /api/files/document/:filename': '刪除文件',
                'POST /api/files/thumbnail/:filename': '生成縮圖'
            },
            ocr: {
                'POST /api/ocr/process': 'OCR 文件處理',
                'POST /api/ocr/batch-process': '批量 OCR 處理',
                'POST /api/ocr/reprocess': '重新處理 OCR',
                'GET /api/ocr/supported-types': '獲取支援的文件類型',
                'GET /api/ocr/stats': 'OCR 統計資訊'
            },
            storage: {
                'GET /api/storage/:fileId': '獲取檔案',
                'DELETE /api/storage/:fileId': '刪除檔案',
                'GET /api/storage/user/:userId': '獲取用戶檔案列表',
                'PUT /api/storage/:fileId/metadata': '更新檔案元資料',
                'POST /api/storage/:fileId/permissions': '授予檔案權限',
                'DELETE /api/storage/:fileId/permissions/:userId': '撤銷檔案權限',
                'POST /api/storage/:fileId/access-url': '生成臨時存取 URL',
                'GET /api/storage/stats/overview': '獲取儲存統計',
                'POST /api/storage/cleanup/permissions': '清理過期權限',
                'POST /api/storage/:fileId/migrate': '檔案遷移'
            },
            messages: {
                'POST /api/messages': '發送訊息',
                'GET /api/messages/conversation/:userId': '獲取對話訊息',
                'GET /api/messages/conversations': '獲取所有對話列表',
                'PUT /api/messages/:messageId/read': '標記訊息為已讀',
                'PUT /api/messages/conversation/:userId/read': '標記對話為已讀',
                'GET /api/messages/stats/reply-rate': '獲取回覆率統計',
                'GET /api/messages/stats': '獲取訊息統計',
                'PUT /api/messages/reply-rate': '更新回覆率'
            },
            subscriptions: {
                'GET /api/subscriptions/plans': '獲取訂閱方案',
                'POST /api/subscriptions': '創建訂閱',
                'GET /api/subscriptions/status': '獲取訂閱狀態',
                'GET /api/subscriptions/history': '獲取訂閱歷史',
                'POST /api/subscriptions/payment/success': '付款成功回調',
                'POST /api/subscriptions/payment/failure': '付款失敗回調',
                'POST /api/subscriptions/calculate-price': '計算訂閱價格',
                'POST /api/subscriptions/:id/cancel': '取消訂閱'
            }
        },
        authentication: {
            type: 'Bearer Token',
            header: 'Authorization: Bearer <token>',
            note: '大部分 API 需要身份驗證'
        },
        fileUpload: {
            maxSize: '10MB',
            supportedFormats: {
                photos: ['JPEG', 'PNG', 'WebP'],
                documents: ['JPEG', 'PNG', 'WebP', 'PDF']
            },
            features: [
                '自動圖片壓縮和尺寸調整',
                'OCR 文件識別',
                '雲端儲存支援',
                '檔案權限管理',
                '臨時存取 URL 生成'
            ]
        }
    });
});
// 錯誤處理中介軟體
app.use((err, _req, res, _next) => {
    console.error('伺服器錯誤:', err);
    // Multer 錯誤處理
    if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
            success: false,
            message: '檔案大小超過限制（最大 10MB）'
        });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
        return res.status(400).json({
            success: false,
            message: '檔案數量超過限制'
        });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({
            success: false,
            message: '不支援的檔案欄位'
        });
    }
    res.status(500).json({
        success: false,
        message: '伺服器內部錯誤',
        error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});
// 404 處理
app.use('*', (_req, res) => {
    res.status(404).json({
        success: false,
        message: '路由不存在',
        availableEndpoints: [
            '/health',
            '/api/docs',
            '/api/auth/*',
            '/api/files/*',
            '/api/ocr/*',
            '/api/storage/*',
            '/api/subscriptions/*',
            '/api/profiles/*',
            '/api/search/*',
            '/api/messages/*'
        ]
    });
});
// 模擬資料庫連接和初始化
const initializeServices = async () => {
    try {
        console.log('🔧 初始化服務...');
        // 創建上傳目錄
        const fs = await Promise.resolve().then(() => __importStar(require('fs/promises')));
        const uploadDirs = [
            uploadDir,
            path_1.default.join(uploadDir, 'photos'),
            path_1.default.join(uploadDir, 'documents'),
            path_1.default.join(uploadDir, 'temp')
        ];
        for (const dir of uploadDirs) {
            try {
                await fs.access(dir);
            }
            catch {
                await fs.mkdir(dir, { recursive: true });
                console.log(`📁 創建目錄: ${dir}`);
            }
        }
        console.log('✅ 服務初始化完成');
        return true;
    }
    catch (error) {
        console.error('❌ 服務初始化失敗:', error);
        return false;
    }
};
// 啟動伺服器
const startServer = async () => {
    try {
        // 初始化服務
        const initialized = await initializeServices();
        if (!initialized) {
            throw new Error('服務初始化失敗');
        }
        // 啟動伺服器
        server.listen(PORT, () => {
            console.log(`🚀 伺服器運行在 port ${PORT}`);
            console.log(`📱 環境: ${process.env.NODE_ENV || 'development'}`);
            console.log(`🔗 健康檢查: http://localhost:${PORT}/health`);
            console.log(`📚 API 文件: http://localhost:${PORT}/api/docs`);
            console.log(`☁️  儲存提供者: ${process.env.STORAGE_PROVIDER || 'local'}`);
            console.log(`📁 上傳目錄: ${path_1.default.resolve(uploadDir)}`);
            if (process.env.STORAGE_PROVIDER === 'aws') {
                console.log(`🪣 S3 Bucket: ${process.env.AWS_S3_BUCKET || 'domestic-helper-platform'}`);
            }
            // 啟動定期任務
            ScheduledTaskService_1.default.start();
            console.log('⏰ 定期任務已啟動');
        });
    }
    catch (error) {
        console.error('❌ 伺服器啟動失敗:', error);
        process.exit(1);
    }
};
startServer();
// 優雅關閉
process.on('SIGTERM', () => {
    console.log('SIGTERM 收到，正在優雅關閉伺服器');
    server.close(() => {
        console.log('伺服器已關閉');
    });
});
process.on('SIGINT', () => {
    console.log('SIGINT 收到，正在優雅關閉伺服器');
    server.close(() => {
        console.log('伺服器已關閉');
        process.exit(0);
    });
});
exports.default = app;
//# sourceMappingURL=index.complete.js.map