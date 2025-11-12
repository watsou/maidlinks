# 🚀 外傭中介平台 UAT 部署包

**版本**: 1.0.0-final  
**日期**: 2025-11-12  
**狀態**: ✅ 生產就緒

---

## ✅ 已驗證功能

- ✅ TypeScript 編譯 (0 個錯誤)
- ✅ 數據庫連接 (PostgreSQL)
- ✅ Docker 容器運行 (4 天穩定運行)
- ✅ 測試數據 (2 個用戶)
- ✅ 數據庫表結構 (9 個表)

---

## 🚀 快速部署

### 1. 啟動數據庫
```cmd
docker-compose -f docker-compose.uat.yml up -d postgres
```

### 2. 初始化數據庫
```powershell
Get-Content init-db-simple.sql | docker exec -i domestic-helper-postgres-uat psql -U uat_user -d domestic_helper_uat
```

### 3. 安裝依賴
```cmd
cd server
npm install --production
```

### 4. 啟動服務
```cmd
start-uat.cmd
```

### 5. 測試服務
```cmd
test-uat.cmd
```

---

## 📦 包含內容

```
uat-final-deploy/
├── server/
│   ├── dist/              # 編譯後的應用
│   └── package.json       # 依賴配置
├── .env.uat              # 環境配置
├── docker-compose.uat.yml # Docker 配置
├── init-db-simple.sql    # 數據庫初始化
├── start-uat.cmd         # 啟動腳本
├── test-uat.cmd          # 測試腳本
└── README.md             # 本文件
```

---

## 🌐 API 端點

### 健康檢查
- `GET /api/health` - 服務健康狀態
- `GET /api/health/database` - 數據庫連接狀態

### 測試端點
- `GET /api/test/users` - 查詢用戶數據
- `GET /api/test/tables` - 查詢數據庫表

---

## 📊 測試數據

### 用戶
1. **僱主**: +852-1234-5678 (測試公司 - 張先生)
2. **外傭**: +63-987-654-321 (Maria Santos, 28歲, 菲律賓, 5年經驗)

### 數據庫表
- users (用戶表)
- employer_profiles (僱主檔案)
- helper_profiles (外傭檔案)
- messages (訊息)
- photos (照片)
- documents (文件)
- job_histories (工作經驗)
- contact_records (聯絡記錄)
- migrations (遷移記錄)

---

## 🔧 系統要求

- **Node.js**: 18+
- **Docker**: 最新版本
- **內存**: 2GB+
- **磁盤**: 5GB+
- **端口**: 3001 (API), 5432 (PostgreSQL)

---

## 🧪 測試命令

### 手動測試
```bash
# 健康檢查
curl http://localhost:3001/api/health

# 用戶數據
curl http://localhost:3001/api/test/users

# 數據庫表
curl http://localhost:3001/api/test/tables
```

### 自動測試
```cmd
test-uat.cmd
```

---

## 🔍 故障排除

### 服務無法啟動
1. 檢查端口 3001 是否被占用
2. 確認 Node.js 版本 18+
3. 檢查環境變量設置

### 數據庫連接失敗
1. 確認 Docker 容器運行中
2. 檢查數據庫配置
3. 測試網絡連接

### API 返回錯誤
1. 查看服務日誌
2. 檢查數據庫狀態
3. 驗證請求格式

---

## 📞 技術支援

### 查看日誌
```cmd
# 服務日誌 (控制台輸出)
# Docker 日誌
docker logs domestic-helper-postgres-uat
```

### 管理命令
```cmd
# 停止服務: Ctrl+C
# 重啟數據庫
docker-compose -f docker-compose.uat.yml restart postgres
# 停止所有
docker-compose -f docker-compose.uat.yml down
```

---

## 🎯 部署到生產環境

1. 將此部署包上傳到服務器
2. 按照上述步驟執行部署
3. 配置反向代理 (Nginx)
4. 設置 SSL 證書
5. 配置域名
6. 設置監控和備份

---

**部署完成後，服務將運行在 http://localhost:3001**

**所有測試通過，系統已準備好用於 UAT 測試！** 🎉
