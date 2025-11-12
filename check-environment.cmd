@echo off
REM 環境檢查腳本
echo 🔍 檢查 UAT 部署環境...

echo.
echo 📋 檢查必要軟件:

REM 檢查 Node.js
echo 檢查 Node.js...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js 未安裝
    echo 請從 https://nodejs.org/ 下載並安裝 Node.js 18+
    set missing_deps=1
) else (
    for /f "tokens=*" %%i in ('node --version') do set node_version=%%i
    echo ✅ Node.js %node_version%
)

REM 檢查 npm
echo 檢查 npm...
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm 未安裝
    set missing_deps=1
) else (
    for /f "tokens=*" %%i in ('npm --version') do set npm_version=%%i
    echo ✅ npm %npm_version%
)

REM 檢查 Git
echo 檢查 Git...
git --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Git 未安裝
    echo 請從 https://git-scm.com/ 下載並安裝 Git
    set missing_deps=1
) else (
    for /f "tokens=*" %%i in ('git --version') do set git_version=%%i
    echo ✅ %git_version%
)

REM 檢查 curl
echo 檢查 curl...
curl --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  curl 未安裝 (測試腳本需要)
    echo Windows 10 1803+ 內建 curl，或可從 https://curl.se/ 下載
) else (
    echo ✅ curl 可用
)

REM 檢查 PostgreSQL (可選)
echo 檢查 PostgreSQL...
psql --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  PostgreSQL 客戶端未安裝 (可選)
    echo 如需本地數據庫，請從 https://www.postgresql.org/ 下載安裝
) else (
    for /f "tokens=*" %%i in ('psql --version') do set psql_version=%%i
    echo ✅ %psql_version%
)

REM 檢查 Docker (可選)
echo 檢查 Docker...
docker --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  Docker 未安裝 (Docker 部署需要)
    echo 如需 Docker 部署，請從 https://www.docker.com/ 下載安裝
) else (
    for /f "tokens=*" %%i in ('docker --version') do set docker_version=%%i
    echo ✅ %docker_version%
)

echo.
echo 📁 檢查項目結構:

if exist "server" (
    echo ✅ server 目錄存在
) else (
    echo ❌ server 目錄不存在
    set missing_structure=1
)

if exist "client" (
    echo ✅ client 目錄存在
) else (
    echo ❌ client 目錄不存在
    set missing_structure=1
)

if exist "server\package.json" (
    echo ✅ server/package.json 存在
) else (
    echo ❌ server/package.json 不存在
    set missing_structure=1
)

if exist "client\package.json" (
    echo ✅ client/package.json 存在
) else (
    echo ❌ client/package.json 不存在
    set missing_structure=1
)

echo.
echo 📝 檢查配置文件:

if exist ".env.example" (
    echo ✅ .env.example 存在
) else (
    echo ❌ .env.example 不存在
)

if exist ".env.uat" (
    echo ✅ .env.uat 存在
) else (
    echo ⚠️  .env.uat 不存在 (部署時會自動創建)
)

if exist "ecosystem.config.js" (
    echo ✅ ecosystem.config.js 存在
) else (
    echo ❌ ecosystem.config.js 不存在
)

echo.
echo 📊 環境檢查結果:

if defined missing_deps (
    echo ❌ 缺少必要軟件，請先安裝
    echo.
    goto end
)

if defined missing_structure (
    echo ❌ 項目結構不完整
    echo.
    goto end
)

echo ✅ 環境檢查通過！可以開始部署

echo.
echo 🚀 下一步:
echo 1. 運行 setup-uat.cmd 開始部署
echo 2. 或運行 npm run deploy:uat 快速部署
echo 3. 或運行 npm run docker:up 使用 Docker 部署

:end
echo.
pause