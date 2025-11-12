import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from 'dotenv';
import path from 'path';
import { db } from './config/database';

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
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'uat',
    uptime: process.uptime(),
    memory: process.memoryUsage()
  });
});

app.get('/api/health/database', (_req: Request, res: Response) => {
  res.json({
    status: 'OK',
    database: 'connected',
    message: 'Database connection simulated for UAT'
  });
});

app.get('/api/health/redis', (_req: Request, res: Response) => {
  res.json({
    status: 'OK',
    redis: 'connected',
    message: 'Redis connection simulated for UAT'
  });
});

// 測試數據庫端點
app.get('/api/test/users', async (_req: Request, res: Response) => {
  try {
    const result = await db.query('SELECT phone_number, user_type, is_verified FROM users LIMIT 10');
    res.json({
      success: true,
      data: result.rows,
      count: result.rowCount
    });
  } catch (error: any) {
    console.error('Database query error:', error);
    res.status(500).json({
      success: false,
      message: 'Database query failed',
      error: error.message
    });
  }
});

app.get('/api/test/tables', async (_req: Request, res: Response) => {
  try {
    const result = await db.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    res.json({
      success: true,
      tables: result.rows.map((row: any) => row.table_name),
      count: result.rowCount
    });
  } catch (error: any) {
    console.error('Database query error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch tables',
      error: error.message
    });
  }
});

// 模擬 API 端點
app.get('/api/auth/status', (_req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Auth service is running',
    authenticated: false
  });
});

app.get('/api/search/helpers', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: [],
    message: 'Search service is running'
  });
});

app.get('/api/profiles/me', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: null,
    message: 'Profile service is running'
  });
});

app.get('/api/messages', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: [],
    message: 'Message service is running'
  });
});

// 靜態文件服務
if (process.env.NODE_ENV === 'uat') {
  const clientBuildPath = path.join(__dirname, '../../client/build');
  
  // 檢查前端構建是否存在
  const fs = require('fs');
  if (fs.existsSync(clientBuildPath)) {
    app.use(express.static(clientBuildPath));
    
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(clientBuildPath, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).json({
          success: false,
          message: 'Frontend not built. Please run: cd client && npm run build'
        });
      }
    });
  } else {
    console.log('⚠️  Frontend build not found. API-only mode.');
  }
}

// 錯誤處理
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 404 處理
app.use('*', (_req: Request, res: Response) => {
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