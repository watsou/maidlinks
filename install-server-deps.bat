@echo off
echo 安裝 Server 依賴項目...
cd server
call npm install
if %errorlevel% neq 0 (
    echo 安裝失敗
    pause
    exit /b 1
)
echo 安裝完成！
cd ..
echo 檢查 TypeScript 編譯...
cd server
call npx tsc --noEmit
cd ..
echo 完成！
pause