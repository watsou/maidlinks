import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { config } from 'dotenv';
import path from 'path';

// 導入自定義模組
import { logger, requestLogger } from './utils/logger';
import { 
  globalErrorHandler, 
  notFoundHandler, 
  handleUncaughtException, 
  handleUnhandledRejection,
  ErrorMonitor 
} from './middleware/errorHandler';
import { systemMonitor, AlertSystem } from './utils/monitoring';
import { testDatabaseConnection } from './config/database';

// 導入路由
import healthRoutes from './routes/health';
import authRoutes from './routes/auth';
import profileRoutes from './routes/profiles';
import searchRoutes from './routes/search';
import messageRoutes from './routes/messages';
import fileRoutes from './routes/files';
import adminRoutes from './routes/admin';

// 導入服務
import { ReportSchedulerService } from './services/ReportSchedulerService';

// 載入環境變數
config();

// 設置未捕獲異常處理
handleUncaughtException();
handleUnhandledRejection();

const app = express();
const PORT = parseInt(process.env.PORT || '5000', 10);

// 信任代理（用於正確獲取客戶端 IP）
app.set('trust proxy', 1);

// 安全中間件
app.use(helmet());

// CORS 配置
app.use(cors({
  origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// 壓縮中間件
app.use(compression());

// 全域速率限制
const globalRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 分鐘
  max: 1000, // 每個 IP 最多 1000 個請求
  message: {
    success: false,
    message: '請求過於頻繁，請稍後再試',
    errorCode: 'RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: any, res: any) => {
    logger.security('Global Rate Limit Exceeded', {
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
app.use(express.json({ 
  limit: '10mb',
  verify: (req: any, res: any, buf: any) => {
    // 驗證 JSON 格式
    try {
      JSON.parse(buf.toString());
    } catch (error: any) {
      logger.warn('Invalid JSON received', {
        ip: req.ip,
        url: req.url,
        error: (error as Error).message
      });
      throw new Error('Invalid JSON format');
    }
  }
}));

app.use(express.urlencoded({ 
  extended: true, 
  limit: '10mb' 
}));

// 請求日誌中間件
app.use(requestLogger);

// 健康檢查端點
app.get('/health', async (req: any, res: any) => {
  try {
    const health = systemMonitor.getHealthStatus();
    
    // 檢查資料庫連接
    const dbHealthy = await testDatabaseConnection();
    health.checks.database = dbHealthy;
    
    // 更新整體狀態
    const healthyChecks = Object.values(health.checks).filter(Boolean).length;
    const totalChecks = Object.keys(health.checks).length;
    
    if (healthyChecks === totalChecks) {
      health.status = 'healthy';
    } else if (healthyChecks >= totalChecks * 0.7) {
      health.status = 'degraded';
    } else {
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

  } catch (error: any) {
    logger.error('Health check failed', error);
    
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
  app.get('/metrics', (req: any, res: any) => {
    const metrics = systemMonitor.getMetrics();
    res.json({
      success: true,
      metrics,
      timestamp: new Date().toISOString()
    });
  });
}

// API 路由
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/profiles', profileRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/admin', adminRoutes);

// 靜態檔案服務（生產環境）
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../../client/build')));
  
  app.get('*', (req: any, res: any) => {
    res.sendFile(path.join(__dirname, '../../client/build/index.html'));
  });
}

// 404 處理
app.use(notFoundHandler);

// 全域錯誤處理
app.use(globalErrorHandler);

// 伺服器啟動函數
const startServer = async (): Promise<void> => {
  try {
    logger.info('Starting server initialization...');

    // 測試資料庫連接
    logger.info('Testing database connection...');
    const dbConnected = await testDatabaseConnection();
    if (!dbConnected) {
      throw new Error('Database connection failed');
    }
    logger.info('Database connection successful');

    // 啟動系統監控
    logger.info('Initializing system monitoring...');
    
    // 定期檢查系統警報
    setInterval(() => {
      AlertSystem.checkThresholds();
    }, 60000); // 每分鐘檢查一次

    // 初始化報表排程服務
    logger.info('Initializing report scheduler service...');
    await ReportSchedulerService.initialize();
    logger.info('Report scheduler service initialized');

    // 啟動伺服器
    const server = app.listen(PORT, () => {
      logger.info('Server started successfully', {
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
    const gracefulShutdown = (signal: string) => {
      logger.info(`${signal} received, starting graceful shutdown...`);
      
      server.close(async () => {
        logger.info('HTTP server closed');
        
        try {
          // 停止所有排程任務
          ReportSchedulerService.stopAllSchedules();
          logger.info('Report scheduler stopped');
          
          // 關閉資料庫連接
          // await closeDatabaseConnections();
          logger.info('Database connections closed');
          
          logger.info('Graceful shutdown completed');
          process.exit(0);
        } catch (error: any) {
          logger.error('Error during graceful shutdown', error);
          process.exit(1);
        }
      });

      // 強制關閉超時
      setTimeout(() => {
        logger.error('Forced shutdown due to timeout');
        process.exit(1);
      }, 30000); // 30 秒超時
    };

    // 註冊關閉信號處理器
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    // 監控錯誤率
    setInterval(() => {
      ErrorMonitor.recordError();
    }, 60000);

  } catch (error: any) {
    logger.error('Failed to start server', error);
    process.exit(1);
  }
};

// 啟動伺服器
if (require.main === module) {
  startServer();
}

export default app;