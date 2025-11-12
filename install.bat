@echo off
echo 🚀 開始安裝外傭中介平台...

REM 檢查 Node.js
echo 📋 檢查 Node.js 版本...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 未找到 Node.js，請先安裝 Node.js 16 或更高版本
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('node --version') do set node_version=%%i
echo ✅ Node.js 版本: %node_version%

REM 安裝根目錄依賴
echo 📦 安裝根目錄依賴...
npm install

REM 安裝前端依賴
echo 📦 安裝前端依賴...
cd client
npm cache clean --force
npm install

if %errorlevel% neq 0 (
    echo ⚠️  npm install 失敗，嘗試清除快取重新安裝...
    if exist node_modules rmdir /s /q node_modules
    if exist package-lock.json del package-lock.json
    npm install
)

REM 安裝後端依賴
echo 📦 安裝後端依賴...
cd ..\server
npm install

REM 回到根目錄
cd ..

REM 複製環境變數範本
echo ⚙️  設定環境變數...
if not exist "server\.env" (
    copy "server\.env.example" "server\.env"
    echo ✅ 已建立 server\.env
)

if not exist "client\.env" (
    copy "client\.env.example" "client\.env"
    echo ✅ 已建立 client\.env
)

echo.
echo 🎉 安裝完成！
echo.
echo 📋 下一步：
echo 1. 編輯 server\.env 設定資料庫連接
echo 2. 執行 'npm run dev' 啟動開發伺服器
echo 3. 開啟 http://localhost:3000 查看前端
echo 4. 開啟 http://localhost:5000/health 檢查後端
echo.
pause