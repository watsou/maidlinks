@echo off
REM UAT 環境啟動腳本 - Mock 模式（不需要數據庫）
echo ========================================
echo   外傭中介平台 UAT 環境啟動 (Mock 模式)
echo ========================================
echo.

REM 設置環境變量
set NODE_ENV=uat
set USE_MOCK_DB=true

echo [1/3] 檢查構建產物...
if not exist "server\dist" (
    echo ❌ server/dist 不存在
    echo 正在構建 server...
    cd server
    call npm run build
    if %errorlevel% neq 0 (
        echo ❌ 構建失敗
        cd ..
        pause
        exit /b 1
    )
    cd ..
)
echo ✅ server/dist 存在

echo.
echo [2/3] 檢查端口...
netstat -ano | findstr :3001 >nul
if %errorlevel% equ 0 (
    echo ⚠️  端口 3001 已被占用
    echo 正在嘗試停止占用進程...
    for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3001') do (
        taskkill /PID %%a /F >nul 2>&1
    )
    timeout /t 2 /nobreak >nul
)
echo ✅ 端口 3001 可用

echo.
echo [3/3] 啟動服務...
echo.
echo ========================================
echo   服務啟動中... (Mock 模式)
echo   API 地址: http://localhost:3001
echo   健康檢查: http://localhost:3001/api/health
echo   按 Ctrl+C 停止服務
echo ========================================
echo.

cd server
node dist/index.simple.js
