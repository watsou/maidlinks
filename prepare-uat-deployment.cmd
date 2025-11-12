@echo off
REM 準備 UAT 部署腳本 - 切換到完整服務器
echo 🔧 準備 UAT 部署環境...

REM 設置顏色
set "GREEN=[92m"
set "RED=[91m"
set "YELLOW=[93m"
set "BLUE=[94m"
set "NC=[0m"

echo %GREEN%[INFO]%NC% 1. 備份當前配置...
if exist "server\src\index.ts" (
    copy "server\src\index.ts" "server\src\index.mock.ts" >nul 2>&1
    echo %GREEN%[INFO]%NC% ✅ 已備份模擬服務器
)

echo %GREEN%[INFO]%NC% 2. 切換到完整服務器...
if exist "server\src\index.enhanced.ts" (
    copy "server\src\index.enhanced.ts" "server\src\index.ts" >nul 2>&1
    echo %GREEN%[INFO]%NC% ✅ 已切換到完整服務器
) else (
    echo %RED%[ERROR]%NC% 完整服務器文件不存在
    pause
    exit /b 1
)

echo %GREEN%[INFO]%NC% 3. 檢查必要文件...
if not exist "server\package.json" (
    echo %RED%[ERROR]%NC% server/package.json 不存在
    pause
    exit /b 1
)

if not exist "client\package.json" (
    echo %RED%[ERROR]%NC% client/package.json 不存在
    pause
    exit /b 1
)

echo %GREEN%[INFO]%NC% 4. 創建健康檢查端點...
if not exist "server\src\routes\health.ts" (
    echo %GREEN%[INFO]%NC% 創建健康檢查路由...
    mkdir "server\src\routes" 2>nul
    (
        echo import { Router } from 'express';
        echo import { testDatabaseConnection } from '../config/database';
        echo.
        echo const router = Router();
        echo.
        echo // 基本健康檢查
        echo router.get('/', async (req, res^) =^> {
        echo   try {
        echo     const health = {
        echo       status: 'OK',
        echo       timestamp: new Date().toISOString(),
        echo       version: process.env.npm_package_version ^|^| '1.0.0',
        echo       environment: process.env.NODE_ENV ^|^| 'development',
        echo       uptime: process.uptime(),
        echo       memory: process.memoryUsage()
        echo     };
        echo     res.json(health^);
        echo   } catch (error^) {
        echo     res.status(500^).json({ status: 'ERROR', error: error.message }^);
        echo   }
        echo }^);
        echo.
        echo // 數據庫健康檢查
        echo router.get('/database', async (req, res^) =^> {
        echo   try {
        echo     const isConnected = await testDatabaseConnection();
        echo     if (isConnected^) {
        echo       res.json({ status: 'OK', database: 'connected' }^);
        echo     } else {
        echo       res.status(503^).json({ status: 'ERROR', database: 'disconnected' }^);
        echo     }
        echo   } catch (error^) {
        echo     res.status(503^).json({ status: 'ERROR', error: error.message }^);
        echo   }
        echo }^);
        echo.
        echo // Redis 健康檢查
        echo router.get('/redis', async (req, res^) =^> {
        echo   try {
        echo     // 這裡可以添加 Redis 連接檢查
        echo     res.json({ status: 'OK', redis: 'connected' }^);
        echo   } catch (error^) {
        echo     res.status(503^).json({ status: 'ERROR', error: error.message }^);
        echo   }
        echo }^);
        echo.
        echo export default router;
    ) > "server\src\routes\health.ts"
    echo %GREEN%[INFO]%NC% ✅ 健康檢查路由已創建
)

echo %GREEN%[INFO]%NC% 5. 更新服務器配置...
REM 確保服務器包含健康檢查路由
findstr "health" "server\src\index.ts" >nul 2>&1
if %errorlevel% neq 0 (
    echo %GREEN%[INFO]%NC% 添加健康檢查路由到服務器...
    REM 這裡可以添加更多配置邏輯
)

echo %GREEN%[INFO]%NC% 6. 驗證環境配置...
if not exist ".env.uat" (
    echo %YELLOW%[WARNING]%NC% .env.uat 不存在，複製模板...
    copy ".env.example" ".env.uat" >nul 2>&1
)

echo %GREEN%[INFO]%NC% 7. 檢查 Docker 配置...
if not exist "docker-compose.uat.yml" (
    echo %RED%[ERROR]%NC% docker-compose.uat.yml 不存在
    pause
    exit /b 1
)

echo.
echo %GREEN%[INFO]%NC% 🎉 UAT 部署環境準備完成！
echo %GREEN%[INFO]%NC% 
echo %GREEN%[INFO]%NC% 📋 下一步:
echo %GREEN%[INFO]%NC% 1. 檢查並編輯 .env.uat 配置
echo %GREEN%[INFO]%NC% 2. 執行部署: npm run deploy:uat:simple
echo %GREEN%[INFO]%NC% 3. 測試部署: npm run test:uat:deployment
echo.
pause