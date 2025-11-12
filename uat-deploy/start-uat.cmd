@echo off
REM UAT 服務啟動腳本
echo ========================================
echo   啟動 UAT 服務
echo ========================================
echo.

set NODE_ENV=uat
set DATABASE_URL=postgresql://uat_user:uat_password@localhost:5432/domestic_helper_uat

echo 啟動服務...
cd server
node dist/index.js
