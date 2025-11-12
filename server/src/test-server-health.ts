// 測試服務器健康狀態和訂閱路由
import express, { Request, Response } from 'express';

// 模擬測試服務器啟動
async function testServerHealth() {
  console.log('🧪 Testing Server Health...');
  
  try {
    // 測試 Express 應用創建
    const app = express();
    console.log('✅ Express app created successfully');
    
    // 測試基本中介軟體
    app.use(express.json());
    console.log('✅ JSON middleware added');
    
    // 測試基本路由
    app.get('/test', (_req: Request, res: Response) => {
      res.json({ status: 'OK', message: 'Test route working' });
    });
    console.log('✅ Test route added');
    
    // 測試訂閱路由導入
    try {
      const subscriptionsRoutes = await import('./routes/subscriptions');
      console.log('✅ Subscription routes imported successfully');
      
      // 測試路由掛載
      app.use('/api/subscriptions', subscriptionsRoutes.default);
      console.log('✅ Subscription routes mounted successfully');
    } catch (importError) {
      console.error('❌ Failed to import subscription routes:', importError);
      return false;
    }
    
    console.log('🎉 All server health tests passed!');
    return true;
    
  } catch (error: any) {
    console.error('❌ Server health test failed:', error);
    return false;
  }
}

// 如果直接執行此檔案，則運行測試
if (require.main === module) {
  testServerHealth()
    .then((success) => {
      if (success) {
        console.log('✅ Server health check completed successfully');
        process.exit(0);
      } else {
        console.log('❌ Server health check failed');
        process.exit(1);
      }
    })
    .catch((error: any) => {
      console.error('Test execution failed:', error);
      process.exit(1);
    });
}

export { testServerHealth };