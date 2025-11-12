import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { testDatabaseConnection, initRedis, closeDatabaseConnections } from './config/database';
import { runMigrations } from './database/migrate';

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
app.use((express as any).json({ limit: '10mb' }));
app.use((express as any).urlencoded({ extended: true, limit: '10mb' }));

// 基本路由
app.get('/health', (req: any, res: any) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// API 路由 (稍後實作)
app.use('/api/auth', (req: any, res: any) => {
  res.json({ message: 'Auth routes will be implemented here' });
});

app.use('/api/users', (req: any, res: any) => {
  res.json({ message: 'User routes will be implemented here' });
});

app.use('/api/search', (req: any, res: any) => {
  res.json({ message: 'Search routes will be implemented here' });
});

app.use('/api/messages', (req: any, res: any) => {
  res.json({ message: 'Message routes will be implemented here' });
});

// 錯誤處理中介軟體
app.use((err: any, req: any, res: any, next: any) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 404 處理
app.use('*', (req: any, res: any) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// 初始化資料庫和啟動伺服器
const startServer = async () => {
  try {
    // 測試資料庫連接
    const dbConnected = await testDatabaseConnection();
    if (!dbConnected) {
      throw new Error('Database connection failed');
    }

    // 初始化 Redis
    await initRedis();

    // 執行資料庫遷移
    await runMigrations();

    // 啟動伺服器
    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📱 Environment: ${process.env.NODE_ENV}`);
      console.log(`🔗 Health check: http://localhost:${PORT}/health`);
    });
  } catch (error: any) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

// 優雅關閉
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(async () => {
    await closeDatabaseConnections();
    console.log('Process terminated');
  });
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  server.close(async () => {
    await closeDatabaseConnections();
    console.log('Process terminated');
    process.exit(0);
  });
});

export default app;