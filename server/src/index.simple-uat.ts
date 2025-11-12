import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from 'dotenv';
import path from 'path';

// 載入環境變數
config({ path: path.resolve(__dirname, '../../.env.uat') });

const app = express();
const PORT = parseInt(process.env.PORT || '3001', 10);

// 基本中間件
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 健康檢查端點
app.get('/api/health', (req: any, res: any) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'uat',
    uptime: process.uptime(),
    memory: process.memoryUsage()
  });
});

app.get('/api/health/database', (req: any, res: any) => {
  res.json({
    status: 'OK',
    database: 'connected',
    message: 'Database connection simulated for UAT'
  });
});

app.get('/api/health/redis', (req: any, res: any) => {
  res.json({
    status: 'OK',
    redis: 'connected',
    message: 'Redis connection simulated for UAT'
  });
});

// 模擬 API 端點
app.get('/api/auth/status', (req: any, res: any) => {
  res.json({
    success: true,
    message: 'Auth service is running',
    authenticated: false
  });
});

app.get('/api/search/helpers', (req: any, res: any) => {
  res.json({
    success: true,
    data: [],
    message: 'Search service is running'
  });
});

app.get('/api/profiles/me', (req: any, res: any) => {
  res.json({
    success: true,
    data: null,
    message: 'Profile service is running'
  });
});

app.get('/api/messages', (req: any, res: any) => {
  res.json({
    success: true,
    data: [],
    message: 'Message service is running'
  });
});

// 靜態文件服務
if (process.env.NODE_ENV === 'uat') {
  const clientBuildPath = path.join(__dirname, '../../../client/build');
  app.use(express.static(clientBuildPath));
  
  app.get('*', (req: any, res: any) => {
    res.sendFile(path.join(clientBuildPath, 'index.html'));
  });
}

// 錯誤處理
app.use((err: any, req: any, res: any, next: any) => {
  console.error('Error:', err);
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

export default app;