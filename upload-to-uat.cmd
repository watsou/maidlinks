@echo off
REM UAT 上傳腳本
echo ========================================
echo   準備上傳到 UAT 環境
echo ========================================
echo.

echo [1/3] 檢查必要文件...
if not exist "server\dist\index.uat.js" (
    echo ❌ UAT 入口文件不存在，正在編譯...
    cd server
    call npx tsc src/index.uat.ts --outDir dist --module commonjs --target es2020 --esModuleInterop --resolveJsonModule --skipLibCheck
    cd ..
)
echo ✅ UAT 入口文件已準備

echo.
echo [2/3] 創建部署包...
if exist "uat-deploy.zip" del "uat-deploy.zip"

REM 創建臨時目錄
if exist "temp-uat" rmdir /s /q "temp-uat"
mkdir temp-uat

REM 複製必要文件
echo 複製 server 文件...
xcopy "server\dist\index.uat.js" "temp-uat\server\dist\" /i /q
xcopy "server\package.json" "temp-uat\server\" /i /q
xcopy "server\init-db-simple.sql" "temp-uat\server\" /i /q

echo 複製配置文件...
xcopy ".env.uat" "temp-uat\" /i /q
xcopy "docker-compose.uat.yml" "temp-uat\" /i /q
xcopy "ecosystem.config.js" "temp-uat\" /i /q

echo 複製文檔...
xcopy "UAT_最終部署報告.md" "temp-uat\" /i /q
xcopy "UAT_快速參考.md" "temp-uat\" /i /q

echo 複製啟動腳本...
xcopy "start-uat.cmd" "temp-uat\" /i /q

echo ✅ 文件複製完成

echo.
echo [3/3] 部署包信息...
echo.
echo 📦 部署包內容:
echo   - server/dist/index.uat.js (UAT 入口文件)
echo   - server/package.json (依賴配置)
echo   - server/init-db-simple.sql (數據庫初始化)
echo   - .env.uat (環境配置)
echo   - docker-compose.uat.yml (Docker 配置)
echo   - 文檔和腳本
echo.
echo 📊 部署包大小:
dir temp-uat /s | find "File(s)"
echo.

echo ========================================
echo   部署包已準備完成
echo ========================================
echo.
echo 📁 部署包位置: temp-uat\
echo.
echo 🚀 下一步:
echo   1. 將 temp-uat 文件夾上傳到 UAT 服務器
echo   2. 在服務器上運行: docker-compose -f docker-compose.uat.yml up -d
echo   3. 初始化數據庫: docker exec -i domestic-helper-postgres-uat psql -U uat_user -d domestic_helper_uat ^< server/init-db-simple.sql
echo   4. 啟動服務: start-uat.cmd
echo.
echo 📚 詳細說明請查看: UAT_最終部署報告.md
echo.

pause
