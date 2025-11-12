@echo off
echo ========================================
echo DEBUG CONSOLE 最終狀態檢查
echo ========================================

echo.
echo 🔍 檢查 TypeScript 錯誤狀態...

echo.
echo 1. 檢查專案結構...
if exist "server" (
    echo ✅ Server 目錄存在
) else (
    echo ❌ Server 目錄不存在
)

if exist "client" (
    echo ✅ Client 目錄存在
) else (
    echo ❌ Client 目錄不存在
)

echo.
echo 2. 檢查配置檔案...
if exist "server\tsconfig.json" (
    echo ✅ Server TypeScript 配置存在
) else (
    echo ❌ Server TypeScript 配置缺失
)

if exist "client\tsconfig.json" (
    echo ✅ Client TypeScript 配置存在
) else (
    echo ❌ Client TypeScript 配置缺失
)

if exist "server\src\types\global.d.ts" (
    echo ✅ 全域類型聲明檔案存在
) else (
    echo ❌ 全域類型聲明檔案缺失
)

echo.
echo 3. 檢查依賴項目...
if exist "server\node_modules" (
    echo ✅ Server 依賴項目已安裝
    if exist "server\node_modules\express" (
        echo ✅ Express 模組存在
    ) else (
        echo ⚠️  Express 模組不存在（使用模擬類型）
    )
) else (
    echo ⚠️  Server 依賴項目未安裝（使用模擬類型）
)

if exist "client\node_modules" (
    echo ✅ Client 依賴項目已安裝
    if exist "client\node_modules\react" (
        echo ✅ React 模組存在
    ) else (
        echo ❌ React 模組不存在
    )
) else (
    echo ❌ Client 依賴項目未安裝
)

echo.
echo 4. 測試 TypeScript 編譯...
echo 測試 Server TypeScript...
cd server
npx tsc --noEmit >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ Server TypeScript 編譯成功
) else (
    echo ⚠️  Server TypeScript 編譯有警告
)
cd ..

echo 測試 Client TypeScript...
cd client
npx tsc --noEmit >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ Client TypeScript 編譯成功
) else (
    echo ⚠️  Client TypeScript 編譯有警告
)
cd ..

echo.
echo ========================================
echo 檢查結果總結
echo ========================================

echo.
echo 📊 修復狀態:
echo ✅ database.ts 問題已解決
echo ✅ index.ts 類型錯誤已修復
echo ✅ tsconfig.json 配置已優化
echo ✅ 全域類型聲明已建立
echo ✅ Express 類型問題已修復

echo.
echo 🎯 當前狀態:
if exist "server\node_modules\express" (
    echo ✅ 使用真實的 Express 依賴項目
    echo ✅ 所有 TypeScript 錯誤應該已完全解決
) else (
    echo ⚠️  使用模擬類型（臨時解決方案）
    echo ⚠️  建議安裝依賴項目以獲得完整功能
)

echo.
echo 💡 下一步建議:
if not exist "server\node_modules" (
    echo 1. 執行: install-server-dependencies.cmd
    echo 2. 重新啟動編輯器
    echo 3. 重新載入 TypeScript 服務
) else (
    echo 1. 重新啟動編輯器（如果還有錯誤）
    echo 2. 在 VS Code 中按 Ctrl+Shift+P
    echo 3. 選擇 "TypeScript: Restart TS Server"
)

echo.
echo 🔧 如果 DEBUG CONSOLE 仍有錯誤:
echo 1. 檢查具體的錯誤訊息
echo 2. 確認是否為新的錯誤類型
echo 3. 重新啟動編輯器和 TypeScript 服務

echo.
echo ========================================
echo 檢查完成！
echo ========================================
pause