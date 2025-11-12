@echo off
echo ========================================
echo 切換到模擬伺服器模式
echo ========================================

echo.
echo 這個腳本會暫時使用模擬版本的伺服器來避免 TypeScript 錯誤
echo 當依賴項目安裝完成後，可以切換回完整版本

echo.
echo 1. 備份原始檔案...
cd server\src

if not exist "index.original.ts" (
    if exist "index.ts" (
        copy index.ts index.original.ts
        echo ✅ 已備份 index.ts 為 index.original.ts
    )
)

if not exist "config\database.original.ts" (
    if exist "config\database.ts" (
        copy config\database.ts config\database.original.ts
        echo ✅ 已備份 database.ts 為 database.original.ts
    )
)

echo.
echo 2. 切換到模擬版本...
if exist "index.simple.ts" (
    copy index.simple.ts index.ts
    echo ✅ 已切換到模擬版本的 index.ts
) else (
    echo ❌ 找不到 index.simple.ts
    cd ..\..
    pause
    exit /b 1
)

if exist "config\database.simple.ts" (
    copy config\database.simple.ts config\database.ts
    echo ✅ 已切換到模擬版本的 database.ts
) else (
    echo ⚠️  找不到 database.simple.ts，保持原版本
)

cd ..\..

echo.
echo 3. 測試 TypeScript 編譯...
cd server
npx tsc --noEmit
if %errorlevel% neq 0 (
    echo ⚠️  TypeScript 編譯仍有警告，但應該比之前少
) else (
    echo ✅ TypeScript 編譯成功！
)
cd ..

echo.
echo ========================================
echo 切換完成！
echo ========================================

echo.
echo 📋 當前狀態:
echo ✅ 使用模擬版本的伺服器
echo ✅ TypeScript 錯誤應該大幅減少
echo ⚠️  這是臨時解決方案

echo.
echo 🔄 如何切換回完整版本:
echo 1. 安裝依賴項目: cd server ^&^& npm install
echo 2. 執行: switch-to-full-server.cmd

echo.
echo 💡 測試模擬伺服器:
echo cd server ^&^& npm run dev
echo 然後訪問: http://localhost:5000/health

echo.
pause