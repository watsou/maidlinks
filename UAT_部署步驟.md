# 🚀 UAT 環境部署步驟指南

## 📋 當前環境狀態

✅ Node.js v22.19.0 已安裝
✅ npm 10.9.3 已安裝
✅ server/node_modules 已安裝
✅ client/node_modules 已安裝
✅ server/dist 已構建
✅ client/build 已構建
✅ .env.uat 配置文件已存在
✅ uploads 目錄已創建
✅ logs 目錄已創建

## 🎯 部署方式選擇

### 方式 1: 簡單啟動（推薦用於測試）

直接運行已構建的應用：

```cmd
start-uat.cmd
```

這會啟動後端服務在 http://localhost:3001

### 方式 2: 使用 PM2（推薦用於生產環境）

1. **安裝 PM2**
```cmd
npm install -g pm2
```

2. **啟動服務**
```cmd
pm2 start ecosystem.config.js --env uat
```

3. **保存配置（開機自啟）**
```cmd
pm2 save
pm2 startup
```

4. **管理服務**
```cmd
pm2 status              # 查看狀態
pm2 logs domestic-helper-uat  # 查看日誌
pm2 restart domestic-helper-uat  # 重啟
pm2 stop domestic-helper-uat     # 停止
```

### 方式 3: Docker 部署

1. **確保 Docker 已安裝**
```cmd
docker --version
```

2. **啟動所有服務**
```cmd
docker-compose -f docker-compose.uat.yml up -d
```

3. **查看狀態**
```cmd
docker-compose -f docker-compose.uat.yml ps
docker-compose -f docker-compose.uat.yml logs -f
```

## 🔧 部署前檢查清單

### 1. 數據庫配置

編輯 `.env.uat` 文件，確認數據庫配置：

```env
DATABASE_URL=postgresql://uat_user:uat_password@localhost:5432/domestic_helper_uat
```

**如果使用本地 PostgreSQL：**

```cmd
# 創建數據庫
createdb domestic_helper_uat

# 或使用 psql
psql -U postgres
CREATE DATABASE domestic_helper_uat;
\q
```

**如果使用 Docker PostgreSQL：**

```cmd
docker-compose -f docker-compose.uat.yml up -d postgres
```

### 2. 運行數據庫遷移

```cmd
cd server
npm run migrate
cd ..
```

### 3. 檢查端口占用

確保端口 3001 (後端) 和 3000 (前端) 未被占用：

```cmd
netstat -ano | findstr :3001
netstat -ano | findstr :3000
```

如果被占用，可以：
- 停止占用進程
- 或修改 `.env.uat` 中的 PORT 配置

## 🧪 部署後測試

### 1. 健康檢查

```cmd
curl http://localhost:3001/api/health
```

預期響應：
```json
{
  "status": "ok",
  "timestamp": "2024-11-07T..."
}
```

### 2. 測試 API 端點

```cmd
# 測試 OCR 支持類型
curl http://localhost:3001/api/ocr/supported-types

# 測試動態表單字段類型
curl http://localhost:3001/api/enhanced-forms/field-types
```

### 3. 訪問前端

打開瀏覽器訪問：http://localhost:3000

## 📊 監控和日誌

### 查看應用日誌

```cmd
# 如果使用 start-uat.cmd
# 日誌會直接顯示在控制台

# 如果使用 PM2
pm2 logs domestic-helper-uat

# 如果使用 Docker
docker-compose -f docker-compose.uat.yml logs -f backend
```

### 日誌文件位置

- 應用日誌: `logs/combined.log`
- 錯誤日誌: `logs/error.log`

## 🔍 常見問題排查

### 問題 1: 端口被占用

```cmd
# 查找占用進程
netstat -ano | findstr :3001

# 結束進程（替換 <PID> 為實際進程ID）
taskkill /PID <PID> /F
```

### 問題 2: 數據庫連接失敗

1. 檢查 PostgreSQL 服務是否運行
2. 確認 `.env.uat` 中的數據庫配置正確
3. 測試數據庫連接：
```cmd
psql -h localhost -U uat_user -d domestic_helper_uat
```

### 問題 3: 構建產物不存在

```cmd
# 重新構建
npm run build:server
npm run build:client
```

### 問題 4: 依賴缺失

```cmd
# 重新安裝依賴
cd server
npm install
cd ../client
npm install
cd ..
```

## 🎯 快速命令參考

```cmd
# 啟動 UAT 環境
start-uat.cmd

# 或使用 PM2
pm2 start ecosystem.config.js --env uat

# 或使用 Docker
docker-compose -f docker-compose.uat.yml up -d

# 停止服務
# Ctrl+C (如果使用 start-uat.cmd)
pm2 stop domestic-helper-uat  # 如果使用 PM2
docker-compose -f docker-compose.uat.yml down  # 如果使用 Docker

# 查看日誌
pm2 logs domestic-helper-uat
docker-compose -f docker-compose.uat.yml logs -f

# 重啟服務
pm2 restart domestic-helper-uat
docker-compose -f docker-compose.uat.yml restart

# 健康檢查
curl http://localhost:3001/api/health
```

## 📞 需要幫助？

- 查看詳細文檔: `UAT_QUICK_START.md`
- 故障排除: `TROUBLESHOOTING.md`
- 設置指南: `SETUP.md`

---

**準備好了嗎？運行 `start-uat.cmd` 開始部署！** 🚀
