@echo off
REM UAT 環境啟動腳本 - 簡化版本
echo ========================================
echo   外傭中介平台 UAT 環境啟動
echo ========================================
echo.

REM 設置環境變量
set NODE_ENV=uat

REM 檢查端口是否被占用
echo [1/4] 檢查端口狀態...
netstat -ano | findstr :3001 >nul
if %errorlevel% equ 0 (
    echo ⚠️  警告: 端口 3001 已被占用
    echo 請先停止占用該端口的進程，或修改 .env.uat 中的 PORT 配置
    pause
    exit /b 1
)
echo ✅ 端口 3001 可用

REM 檢查構建產物
echo.
echo [2/4] 檢查構建產物...
if not exist "server\dist" (
    echo ❌ server/dist 不存在，請先運行: npm run build:server
    pause
    exit /b 1
)
echo ✅ server/dist 存在

if not exist "client\build" (
    echo ⚠️  client/build 不存在，將只啟動後端服務
) else (
    echo ✅ client/build 存在
)

REM 檢查環境配置
echo.
echo [3/4] 檢查環境配置...
if not exist ".env.uat" (
    echo ❌ .env.uat 不存在
    echo 正在從模板創建...
    copy .env.example .env.uat
    echo ⚠️  請編輯 .env.uat 配置數據庫等信息後重新運行
    pause
    exit /b 1
)
echo ✅ .env.uat 存在

REM 啟動服務
echo.
echo [4/4] 啟動 UAT 服務...
echo.
echo ========================================
echo   服務啟動中...
echo   API 地址: http://localhost:3001
echo   前端地址: http://localhost:3000
echo   按 Ctrl+C 停止服務
echo ========================================
echo.

cd server
node dist/index.js
