# 🚀 UAT 環境快速啟動指南

## 📋 前置要求

### 必要軟件
- **Node.js 18+** - [下載安裝](https://nodejs.org/)
- **PostgreSQL 14+** - [下載安裝](https://www.postgresql.org/download/)
- **Git** - [下載安裝](https://git-scm.com/)

### 可選軟件
- **PM2** - 進程管理器 (`npm install -g pm2`)
- **Docker** - 容器化部署 ([下載安裝](https://www.docker.com/))

## ⚡ 快速部署（5分鐘）

### 方法 1: 自動部署腳本

```bash
# 1. 克隆項目
git clone <your-repository-url>
cd domestic-helper-platform

# 2. 設置環境變量
cp .env.example .env.uat
# 編輯 .env.uat 文件，設置數據庫連接等配置

# 3. 執行自動部署
npm run deploy:uat
```

### 方法 2: Docker 部署

```bash
# 1. 克隆項目
git clone <your-repository-url>
cd domestic-helper-platform

# 2. 使用 Docker Compose 啟動
docker-compose -f docker-compose.uat.yml up -d

# 3. 查看服務狀態
docker-compose -f docker-compose.uat.yml ps
```

### 方法 3: 手動部署

```bash
# 1. 安裝依賴
npm run install:all

# 2. 設置環境變量
cp .env.example .env.uat
# 編輯配置文件

# 3. 設置數據庫
createdb domestic_helper_uat
npm run migrate:uat

# 4. 構建應用
npm run build:uat

# 5. 啟動服務
npm run start:uat
```

## 🔧 環境配置

### 最小配置 (.env.uat)

```env
# 基本配置
NODE_ENV=uat
PORT=3001

# 數據庫配置
DATABASE_URL=postgresql://username:password@localhost:5432/domestic_helper_uat

# JWT 配置
JWT_SECRET=your-secret-key-here

# 文件上傳
UPLOAD_DIR=./uploads
```

### 完整配置

請參考 `.env.uat` 文件中的詳細配置選項。

## 🧪 測試驗證

### 自動測試

```bash
# 執行完整測試套件
npm run test:uat
```

### 手動驗證

1. **健康檢查**
   ```bash
   curl http://localhost:3001/api/health
   ```

2. **前端訪問**
   - 打開瀏覽器訪問: http://localhost:3000

3. **API 測試**
   ```bash
   curl http://localhost:3001/api/ocr/supported-types
   curl http://localhost:3001/api/enhanced-forms/field-types
   ```

## 📊 監控和管理

### PM2 管理

```bash
# 查看服務狀態
pm2 status

# 查看日誌
pm2 logs domestic-helper-uat

# 重啟服務
pm2 restart domestic-helper-uat

# 停止服務
pm2 stop domestic-helper-uat
```

### Docker 管理

```bash
# 查看容器狀態
docker-compose -f docker-compose.uat.yml ps

# 查看日誌
docker-compose -f docker-compose.uat.yml logs -f

# 重啟服務
docker-compose -f docker-compose.uat.yml restart

# 停止服務
docker-compose -f docker-compose.uat.yml down
```

## 🔍 故障排除

### 常見問題

1. **端口被占用**
   ```bash
   # Windows
   netstat -ano | findstr :3001
   taskkill /PID <PID> /F
   
   # Linux/Mac
   lsof -i :3001
   kill -9 <PID>
   ```

2. **數據庫連接失敗**
   ```bash
   # 檢查 PostgreSQL 服務
   # Windows: 服務管理器中查看 PostgreSQL 服務
   # Linux: sudo systemctl status postgresql
   
   # 測試連接
   psql -h localhost -U username -d domestic_helper_uat
   ```

3. **權限問題**
   ```bash
   # 創建上傳目錄
   mkdir -p uploads logs
   
   # Windows 不需要設置權限
   # Linux/Mac: chmod 755 uploads logs
   ```

### 日誌查看

```bash
# 應用日誌
tail -f logs/combined.log

# 錯誤日誌
tail -f logs/err.log

# PM2 日誌
pm2 logs domestic-helper-uat --lines 100
```

## 📱 測試賬號

### 預設測試用戶

```javascript
// 僱主賬號
{
  phone: "+852-1234-5678",
  userType: "employer"
}

// 外傭賬號
{
  phone: "+63-987-654-321",
  userType: "helper"
}

// 管理員賬號
{
  phone: "+852-0000-0001",
  userType: "admin"
}
```

### 測試數據

```bash
# 導入測試數據
npm run seed:uat

# 清理測試數據
npm run clean:test-data
```

## 🌐 訪問地址

- **前端應用**: http://localhost:3000
- **API 服務**: http://localhost:3001
- **健康檢查**: http://localhost:3001/api/health
- **API 文檔**: http://localhost:3001/api/docs (如果啟用)

## 📞 支援

如果遇到問題：

1. 查看 [UAT_DEPLOYMENT_GUIDE.md](./UAT_DEPLOYMENT_GUIDE.md) 詳細指南
2. 檢查 [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) 故障排除
3. 提交 GitHub Issue
4. 聯絡技術支援

## ✅ 部署檢查清單

- [ ] Node.js 18+ 已安裝
- [ ] PostgreSQL 已安裝並運行
- [ ] 環境變量已配置
- [ ] 數據庫已創建並遷移
- [ ] 應用已構建
- [ ] 服務已啟動
- [ ] 健康檢查通過
- [ ] 前端可正常訪問
- [ ] API 端點響應正常

---

**🎉 恭喜！您的 UAT 環境已準備就緒！**