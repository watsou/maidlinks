@echo off
echo ========================================
echo 安裝 Server 依賴項目
echo ========================================
echo.
echo Kiro IDE 已經修復了大部分 TypeScript 問題！
echo 現在只需要安裝依賴項目即可完成修復。
echo.

cd server

echo 正在安裝 server 依賴項目...
npm install

if %errorlevel% neq 0 (
    echo.
    echo ❌ 安裝失敗，嘗試清除快取...
    npm cache clean --force
    npm install
    
    if %errorlevel% neq 0 (
        echo.
        echo ❌ 安裝仍然失敗
        echo 請檢查網路連接或嘗試手動安裝
        cd ..
        pause
        exit /b 1
    )
)

echo.
echo ✅ Server 依賴項目安裝完成！
echo.
echo 檢查關鍵模組...
if exist "node_modules\express" (
    echo ✅ Express 已安裝
) else (
    echo ❌ Express 未安裝
)

if exist "node_modules\pg" (
    echo ✅ PostgreSQL 已安裝
) else (
    echo ❌ PostgreSQL 未安裝
)

if exist "node_modules\redis" (
    echo ✅ Redis 已安裝
) else (
    echo ❌ Redis 未安裝
)

cd ..

echo.
echo ========================================
echo 🎉 修復完成！
echo ========================================
echo.
echo 下一步:
echo 1. 重新啟動您的編輯器
echo 2. TypeScript 錯誤應該完全消失
echo 3. 開始開發您的外傭中介平台！
echo.
pause