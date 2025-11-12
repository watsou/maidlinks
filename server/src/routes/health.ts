import { Router } from 'express';

const router = Router();

// 基本健康檢查
router.get('/', async (req: any, res: any) => {
  try {
    const health = {
      status: 'OK',
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      uptime: process.uptime(),
      memory: process.memoryUsage()
    };
    res.json(health);
  } catch (error: any) {
    res.status(500).json({ status: 'ERROR', error: error.message });
  }
});

// 數據庫健康檢查
router.get('/database', async (req: any, res: any) => {
  try {
    // 這裡可以添加實際的數據庫連接檢查
    res.json({ status: 'OK', database: 'connected' });
  } catch (error: any) {
    res.status(503).json({ status: 'ERROR', error: error.message });
  }
});

// Redis 健康檢查
router.get('/redis', async (req: any, res: any) => {
  try {
    // 這裡可以添加 Redis 連接檢查
    res.json({ status: 'OK', redis: 'connected' });
  } catch (error: any) {
    res.status(503).json({ status: 'ERROR', error: error.message });
  }
});

export default router;