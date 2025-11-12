# 🚀 UAT 部署快速參考卡

## 📦 一鍵部署

```cmd
deploy-uat-complete.cmd
```

這個腳本會引導你完成所有部署步驟。

## ⚡ 快速命令

### 啟動服務
```cmd
start-uat.cmd
```

### 測試服務
```cmd
test-uat-simple.cmd
```

### 設置數據庫
```cmd
setup-database-uat.cmd
```

## 🔧 手動步驟（如果需要）

### 1. 安裝依賴
```cmd
cd server
npm install
cd ../client
npm install
cd ..
```

### 2. 構建應用
```cmd
cd server
npm run build
cd ../client
npm run build
cd ..
```

### 3. 設置環境變量
```cmd
copy .env.example .env.uat
notepad .env.uat
```

### 4. 創建數據庫
```cmd
# 使用 PostgreSQL
createdb domestic_helper_uat

# 或使用 Docker
docker-compose -f docker-compose.uat.yml up -d postgres
```

### 5. 運行遷移
```cmd
cd server
npm run migrate
cd ..
```

### 6. 啟動服務
```cmd
cd server
node dist/index.js
```

## 🧪 測試命令

### 健康檢查
```cmd
curl http://localhost:3001/api/health
```

### 測試 API
```cmd
curl http://localhost:3001/api/ocr/supported-types
curl http://localhost:3001/api/enhanced-forms/field-types
```

## 📊 使用 PM2（可選）

### 安裝 PM2
```cmd
npm install -g pm2
```

### 啟動
```cmd
pm2 start ecosystem.config.js --env uat
pm2 save
```

### 管理
```cmd
pm2 status                      # 查看狀態
pm2 logs domestic-helper-uat    # 查看日誌
pm2 restart domestic-helper-uat # 重啟
pm2 stop domestic-helper-uat    # 停止
pm2 delete domestic-helper-uat  # 刪除
```

## 🐳 使用 Docker（可選）

### 啟動所有服務
```cmd
docker-compose -f docker-compose.uat.yml up -d
```

### 管理
```cmd
docker-compose -f docker-compose.uat.yml ps      # 查看狀態
docker-compose -f docker-compose.uat.yml logs -f # 查看日誌
docker-compose -f docker-compose.uat.yml restart # 重啟
docker-compose -f docker-compose.uat.yml down    # 停止
```

## 🔍 故障排查

### 端口被占用
```cmd
netstat -ano | findstr :3001
taskkill /PID <PID> /F
```

### 查看日誌
```cmd
type logs\combined.log
type logs\error.log
```

### 重新構建
```cmd
cd server
npm run build
cd ../client
npm run build
cd ..
```

### 清理並重新安裝
```cmd
# 清理
rmdir /s /q server\node_modules
rmdir /s /q client\node_modules
rmdir /s /q server\dist
rmdir /s /q client\build

# 重新安裝
cd server
npm install
npm run build
cd ../client
npm install
npm run build
cd ..
```

## 📍 重要文件位置

- **環境配置**: `.env.uat`
- **服務端代碼**: `server/src/`
- **客戶端代碼**: `client/src/`
- **構建產物**: `server/dist/`, `client/build/`
- **上傳文件**: `uploads/`
- **日誌文件**: `logs/`
- **PM2 配置**: `ecosystem.config.js`
- **Docker 配置**: `docker-compose.uat.yml`

## 🌐 訪問地址

- **API 服務**: http://localhost:3001
- **前端應用**: http://localhost:3000
- **健康檢查**: http://localhost:3001/api/health

## 📚 詳細文檔

- **完整部署指南**: `UAT_部署步驟.md`
- **快速啟動**: `UAT_QUICK_START.md`
- **故障排除**: `TROUBLESHOOTING.md`
- **設置指南**: `SETUP.md`

## ✅ 部署檢查清單

- [ ] Node.js 18+ 已安裝
- [ ] npm 已安裝
- [ ] 依賴已安裝 (server & client)
- [ ] 應用已構建 (server & client)
- [ ] .env.uat 已配置
- [ ] 數據庫已創建
- [ ] 數據庫遷移已運行
- [ ] uploads 和 logs 目錄已創建
- [ ] 端口 3001 和 3000 未被占用
- [ ] 服務已啟動
- [ ] 健康檢查通過

---

**需要幫助？運行 `deploy-uat-complete.cmd` 獲取交互式部署指導！**
