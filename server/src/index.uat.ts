import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from 'dotenv';
import path from 'path';
import { db, testDatabaseConnection } from './config/database';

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
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'uat',
    uptime: process.uptime(),
    memory: process.memoryUsage()
  });
});

app.get('/api/health/database', async (_req: Request, res: Response) => {
  try {
    const isConnected = await testDatabaseConnection();
    res.json({
      success: true,
      message: isConnected ? 'Database connection OK' : 'Database connection failed',
      database: {
        status: isConnected ? 'connected' : 'disconnected',
        type: 'postgresql'
      }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Database health check failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// 測試數據庫查詢
app.get('/api/test/users', async (_req: Request, res: Response) => {
  try {
    const result = await db.query('SELECT phone_number, user_type, is_verified FROM users LIMIT 10');
    res.json({
      success: true,
      data: result.rows,
      count: result.rowCount
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Database query failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// 測試數據庫表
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
      tables: result.rows.map((row: { table_name: string }) => row.table_name),
      count: result.rowCount
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch tables',
      error: error instanceof Error ? error.message : 'Unknown error'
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

app.get('/api/search/helpers', async (_req: Request, res: Response) => {
  try {
    const result = await db.query(`
      SELECT 
        u.id,
        u.phone_number,
        hp.name,
        hp.age,
        hp.nationality,
        hp.years_of_experience
      FROM users u
      JOIN helper_profiles hp ON u.id = hp.user_id
      WHERE u.user_type = 'helper'
      LIMIT 10
    `);
    res.json({
      success: true,
      data: result.rows,
      message: 'Search service is running'
    });
  } catch (error: any) {
    res.json({
      success: true,
      data: [],
      message: 'Search service is running (mock mode)'
    });
  }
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
  const clientBuildPath = path.join(__dirname, '../../../client/build');
  app.use(express.static(clientBuildPath));
  
  app.get('*', (_req: Request, res: Response) => {
    res.sendFile(path.join(clientBuildPath, 'index.html'), (err) => {
      if (err) {
        res.status(404).json({
          success: false,
          message: 'Frontend not built. Run: cd client && npm run build'
        });
      }
    });
  });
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
const startServer = async () => {
  try {
    // 測試數據庫連接
    const dbConnected = await testDatabaseConnection();
    if (dbConnected) {
      console.log('✅ Database connected');
    } else {
      console.log('⚠️  Database connection failed, running in limited mode');
    }

    const server = app.listen(PORT, () => {
      console.log('========================================');
      console.log('🚀 服務器運行在 http://localhost:' + PORT);
      console.log('📱 前端應用: http://localhost:' + PORT);
      console.log('🔍 健康檢查: http://localhost:' + PORT + '/api/health');
      console.log('🌍 環境: ' + (process.env.NODE_ENV || 'uat'));
      console.log('========================================');
    });

    // 優雅關閉
    process.on('SIGTERM', () => {
      console.log('SIGTERM received, shutting down gracefully');
      server.close(() => {
        console.log('Server terminated');
        db.end();
      });
    });

    process.on('SIGINT', () => {
      console.log('SIGINT received, shutting down gracefully');
      server.close(() => {
        console.log('Server terminated');
        db.end();
        process.exit(0);
      });
    });
  } catch (error: any) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export default app;
