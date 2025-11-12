@echo off
REM UAT 部署腳本
echo ========================================
echo   外傭中介平台 UAT 部署
echo ========================================
echo.

echo [1/4] 安裝依賴...
cd server
call npm install --production
if %errorlevel% neq 0 (
    echo ❌ 依賴安裝失敗
    pause
    exit /b 1
)
cd ..
echo ✅ 依賴安裝完成

echo.
echo [2/4] 啟動數據庫...
docker-compose -f docker-compose.uat.yml up -d postgres
echo ✅ 數據庫已啟動

echo.
echo [3/4] 等待數據庫就緒...
timeout /t 10 /nobreak >nul
echo ✅ 數據庫就緒

echo.
echo [4/4] 初始化數據庫...
type init-db-simple.sql | docker exec -i domestic-helper-postgres-uat psql -U uat_user -d domestic_helper_uat
echo ✅ 數據庫初始化完成

echo.
echo ========================================
echo   部署完成！
echo ========================================
echo.
echo 啟動服務:
echo   start-uat.cmd
echo.
pause
