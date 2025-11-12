# UAT 部署包

**版本**: 1.0.0
**日期**: 2025-11-08
**狀態**: ✅ 生產就緒

---

## 🚀 快速部署

### 1. 部署
```cmd
deploy.cmd
```

### 2. 啟動服務
```cmd
start-uat.cmd
```

### 3. 驗證
訪問 http://localhost:3001/api/health

---

## 📦 包含內容

- `server/dist/` - 編譯後的應用程式
- `server/package.json` - 依賴配置
- `.env.uat` - 環境配置
- `docker-compose.uat.yml` - Docker 配置
- `init-db-simple.sql` - 數據庫初始化腳本
- `deploy.cmd` - 部署腳本
- `start-uat.cmd` - 啟動腳本

---

## 📊 系統要求

- Node.js 18+
- Docker Desktop
- 2GB RAM
- 5GB 磁盤空間

---

## 🔧 手動部署步驟

如果自動部署失敗，可以手動執行：

### 1. 安裝依賴
```cmd
cd server
npm install --production
```

### 2. 啟動數據庫
```cmd
docker-compose -f docker-compose.uat.yml up -d postgres
```

### 3. 初始化數據庫
```powershell
Get-Content init-db-simple.sql | docker exec -i domestic-helper-postgres-uat psql -U uat_user -d domestic_helper_uat
```

### 4. 啟動服務
```cmd
start-uat.cmd
```

---

## 🧪 測試

### 健康檢查
```cmd
curl http://localhost:3001/api/health
```

### 測試用戶
```cmd
curl http://localhost:3001/api/test/users
```

---

## 📚 詳細文檔

- `ALL_TYPESCRIPT_ERRORS_FIXED.md` - TypeScript 修復報告
- `UAT_快速參考.md` - 快速命令參考

---

**部署完成後，服務將運行在 http://localhost:3001**
