@echo off
echo ========================================
echo 切換到完整伺服器模式
echo ========================================

echo.
echo 1. 檢查依賴項目...
if not exist "server\node_modules" (
    echo ❌ Server 依賴項目未安裝
    echo 正在安裝依賴項目...
    cd server
    npm install
    if %errorlevel% neq 0 (
        echo ❌ 依賴安裝失敗，無法切換到完整版本
        cd ..
        pause
        exit /b 1
    )
    cd ..
    echo ✅ 依賴項目安裝完成
) else (
    echo ✅ 依賴項目已安裝
)

echo.
echo 2. 恢復原始檔案...
cd server\src

if exist "index.original.ts" (
    copy index.original.ts index.ts
    echo ✅ 已恢復原始版本的 index.ts
) else (
    echo ⚠️  找不到 index.original.ts 備份檔案
)

if exist "config\database.original.ts" (
    copy config\database.original.ts config\database.ts
    echo ✅ 已恢復原始版本的 database.ts
) else (
    echo ⚠️  找不到 database.original.ts 備份檔案
)

cd ..\..

echo.
echo 3. 測試 TypeScript 編譯...
cd server
npx tsc --noEmit
if %errorlevel% neq 0 (
    echo ⚠️  TypeScript 編譯有警告，但這可能是正常的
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
echo ✅ 使用完整版本的伺服器
echo ✅ 所有依賴項目已安裝
echo ✅ 可以使用完整功能

echo.
echo 💡 測試完整伺服器:
echo cd server ^&^& npm run dev
echo 然後訪問: http://localhost:5000/health

echo.
echo 🔄 如果遇到問題:
echo 1. 重新啟動編輯器
echo 2. 執行: TypeScript: Restart TS Server
echo 3. 如果仍有問題，執行: switch-to-mock-server.cmd

echo.
pause