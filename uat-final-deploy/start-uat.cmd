@echo off
REM UAT 服務啟動腳本
echo ========================================
echo   外傭中介平台 UAT 服務
echo ========================================
echo.

set NODE_ENV=uat
set DATABASE_URL=postgresql://uat_user:uat_password@localhost:5432/domestic_helper_uat

echo 正在啟動 UAT 服務...
echo API 地址: http://localhost:3001
echo 健康檢查: http://localhost:3001/api/health
echo.

cd server
node dist/server/src/index.js
