# UAT 部署腳本 - PowerShell 版本
# 使用方法: .\deploy-uat.ps1

Write-Host "🚀 開始 UAT 環境部署..." -ForegroundColor Green

# 函數：打印彩色消息
function Write-Info {
    param($Message)
    Write-Host "[INFO] $Message" -ForegroundColor Green
}

function Write-Warning {
    param($Message)
    Write-Host "[WARNING] $Message" -ForegroundColor Yellow
}

function Write-Error {
    param($Message)
    Write-Host "[ERROR] $Message" -ForegroundColor Red
}

# 檢查必要的工具
Write-Info "檢查部署要求..."

try {
    $nodeVersion = node --version
    Write-Info "✅ Node.js $nodeVersion"
} catch {
    Write-Error "❌ Node.js 未安裝，請先安裝 Node.js 18+"
    exit 1
}

try {
    $npmVersion = npm --version
    Write-Info "✅ npm $npmVersion"
} catch {
    Write-Error "❌ npm 未安裝"
    exit 1
}

# 創建必要目錄
Write-Info "創建必要目錄..."
@("uploads", "logs", "backup") | ForEach-Object {
    if (!(Test-Path $_)) {
        New-Item -ItemType Directory -Path $_ -Force | Out-Null
        Write-Info "✅ 創建目錄: $_"
    }
}

# 備份當前版本
Write-Info "備份當前版本..."
if (Test-Path "server\dist") {
    if (Test-Path "backup\dist") {
        Remove-Item "backup\dist" -Recurse -Force
    }
    Copy-Item "server\dist" "backup\dist" -Recurse -Force
    Write-Info "✅ 服務端備份完成"
}

if (Test-Path "client\build") {
    if (Test-Path "backup\build") {
        Remove-Item "backup\build" -Recurse -Force
    }
    Copy-Item "client\build" "backup\build" -Recurse -Force
    Write-Info "✅ 客戶端備份完成"
}

# 檢查環境配置
if (!(Test-Path ".env.uat")) {
    Write-Warning "⚠️ .env.uat 文件不存在，從模板複製..."
    Copy-Item ".env.example" ".env.uat"
    Write-Warning "請編輯 .env.uat 文件配置數據庫等信息"
    Write-Host "按任意鍵繼續..." -NoNewline
    $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
    Write-Host ""
}

# 安裝依賴
Write-Info "安裝服務端依賴..."
Set-Location "server"
try {
    npm install
    Write-Info "✅ 服務端依賴安裝完成"
} catch {
    Write-Error "❌ 服務端依賴安裝失敗"
    Set-Location ".."
    exit 1
}
Set-Location ".."

Write-Info "安裝客戶端依賴..."
Set-Location "client"
try {
    npm install
    Write-Info "✅ 客戶端依賴安裝完成"
} catch {
    Write-Error "❌ 客戶端依賴安裝失敗"
    Set-Location ".."
    exit 1
}
Set-Location ".."

# 構建應用
Write-Info "構建服務端..."
Set-Location "server"
try {
    npm run build
    Write-Info "✅ 服務端構建完成"
} catch {
    Write-Error "❌ 服務端構建失敗"
    Set-Location ".."
    exit 1
}
Set-Location ".."

Write-Info "構建客戶端..."
Set-Location "client"
try {
    npm run build
    Write-Info "✅ 客戶端構建完成"
} catch {
    Write-Error "❌ 客戶端構建失敗"
    Set-Location ".."
    exit 1
}
Set-Location ".."

# 檢查 PM2
try {
    $pm2Version = pm2 --version
    Write-Info "✅ PM2 $pm2Version"
} catch {
    Write-Info "安裝 PM2..."
    npm install -g pm2
}

# 停止現有服務
Write-Info "停止現有服務..."
try {
    pm2 stop domestic-helper-uat 2>$null
    pm2 delete domestic-helper-uat 2>$null
} catch {
    # 忽略錯誤，可能是首次部署
}

# 啟動新服務
Write-Info "啟動服務..."
try {
    pm2 start ecosystem.config.js --env uat
    pm2 save
    Write-Info "✅ 服務啟動完成"
} catch {
    Write-Error "❌ 服務啟動失敗"
    exit 1
}

# 等待服務啟動
Write-Info "等待服務啟動..."
Start-Sleep -Seconds 10

# 健康檢查
Write-Info "執行健康檢查..."
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3001/api/health" -UseBasicParsing -TimeoutSec 10
    if ($response.StatusCode -eq 200) {
        Write-Info "✅ 服務健康檢查通過"
    } else {
        Write-Error "❌ 服務健康檢查失敗 - HTTP $($response.StatusCode)"
        Write-Info "查看日誌:"
        pm2 logs domestic-helper-uat --lines 20
        exit 1
    }
} catch {
    Write-Error "❌ 服務健康檢查失敗 - 連接錯誤"
    Write-Info "查看日誌:"
    pm2 logs domestic-helper-uat --lines 20
    exit 1
}

# 清理
Write-Info "清理臨時文件..."
@("server\.tsbuildinfo", "client\.eslintcache") | ForEach-Object {
    if (Test-Path $_) {
        Remove-Item $_ -Force
    }
}

Write-Info "✅ 清理完成"

Write-Host ""
Write-Info "🎉 UAT 部署完成！"
Write-Info "應用地址: http://localhost:3000"
Write-Info "API 地址: http://localhost:3001"
Write-Info "查看日誌: pm2 logs domestic-helper-uat"
Write-Info "查看狀態: pm2 status"
Write-Host ""

Write-Host "按任意鍵退出..." -NoNewline
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
Write-Host ""