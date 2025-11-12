import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import path from 'path';
import { createServer } from 'http';

// 路由導入
import authRoutes from './routes/auth';
import filesRoutes from './routes/files';
import ocrRoutes from './routes/ocr';
import storageRoutes from './routes/storage';
import profilesRoutes from './routes/profiles';
import searchRoutes from './routes/search';
import messagesRoutes from './routes/messages';
import subscriptionsRoutes from './routes/subscriptions';
import contactsRoutes from './routes/contacts';
import systemSettingsRoutes from './routes/systemSettings';

// 服務導入
import ScheduledTaskService from './services/ScheduledTaskService';

// 載入環境變數
dotenv.config();

const app = express();
const server = createServer(app);
const PORT = parseInt(process.env.PORT || '5000', 10);

// 中介軟體
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 靜態檔案服務（用於本地儲存）
const uploadDir = process.env.UPLOAD_DIR || 'uploads';
app.use('/uploads', express.static(path.resolve(uploadDir)));

// 基本路由
app.get('/health', (_req: Request, res: Response) => {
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
app.use('/api/auth', authRoutes);
app.use('/api/files', filesRoutes);
app.use('/api/ocr', ocrRoutes);
app.use('/api/storage', storageRoutes);
app.use('/api/profiles', profilesRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/messages', messagesRoutes);
app.use('/api/subscriptions', subscriptionsRoutes);
app.use('/api/contacts', contactsRoutes);
app.use('/api/system-settings', systemSettingsRoutes);

// 用戶相關路由（稍後實作）
app.use('/api/users', (_req: Request, res: Response) => {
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
app.get('/api/docs', (_req: Request, res: Response) => {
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
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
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
app.use('*', (_req: Request, res: Response) => {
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
const initializeServices = async (): Promise<boolean> => {
  try {
    console.log('🔧 初始化服務...');
    
    // 創建上傳目錄
    const fs = await import('fs/promises');
    const uploadDirs = [
      uploadDir,
      path.join(uploadDir, 'photos'),
      path.join(uploadDir, 'documents'),
      path.join(uploadDir, 'temp')
    ];
    
    for (const dir of uploadDirs) {
      try {
        await fs.access(dir);
      } catch {
        await fs.mkdir(dir, { recursive: true });
        console.log(`📁 創建目錄: ${dir}`);
      }
    }
    
    console.log('✅ 服務初始化完成');
    return true;
  } catch (error: any) {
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
      console.log(`📁 上傳目錄: ${path.resolve(uploadDir)}`);
      
      if (process.env.STORAGE_PROVIDER === 'aws') {
        console.log(`🪣 S3 Bucket: ${process.env.AWS_S3_BUCKET || 'domestic-helper-platform'}`);
      }

      // 啟動定期任務
      ScheduledTaskService.start();
      console.log('⏰ 定期任務已啟動');
    });
  } catch (error: any) {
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

export default app;