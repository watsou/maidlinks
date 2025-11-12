# 外傭中介平台 - 設定指南

## 快速設定步驟

### 1. 安裝 Node.js 依賴項目

```bash
# 在根目錄安裝依賴
npm install

# 安裝前端依賴
cd client
npm install

# 安裝後端依賴
cd ../server
npm install
```

### 2. 環境變數設定

```bash
# 複製環境變數範本
cp server/.env.example server/.env
cp client/.env.example client/.env
```

編輯 `server/.env` 檔案，填入以下必要配置：

```env
# 基本配置
PORT=5000
NODE_ENV=development

# 資料庫配置（請先建立 PostgreSQL 資料庫）
DATABASE_URL=postgresql://username:password@localhost:5432/domestic_helper_platform
REDIS_URL=redis://localhost:6379

# JWT 配置
JWT_SECRET=your-super-secret-jwt-key-here
JWT_REFRESH_SECRET=your-super-secret-refresh-key-here

# CORS 配置
CORS_ORIGIN=http://localhost:3000
```

編輯 `client/.env` 檔案：

```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_APP_NAME=外傭中介平台
```

### 3. 資料庫設定

確保您已安裝並啟動：
- PostgreSQL 12+
- Redis 6+

建立資料庫：
```bash
# 使用 PostgreSQL 命令列工具
createdb domestic_helper_platform

# 或使用 SQL
CREATE DATABASE domestic_helper_platform;
```

### 4. 執行資料庫遷移

```bash
cd server
npm run db:migrate
```

### 5. 啟動開發伺服器

```bash
# 在根目錄同時啟動前後端
npm run dev

# 或分別啟動
npm run server  # 後端 (http://localhost:5000)
npm run client  # 前端 (http://localhost:3000)
```

## 常見問題解決

### 問題 1: "Cannot find module 'react'"

**解決方案：**
```bash
cd client
npm install
```

### 問題 2: 資料庫連接失敗

**解決方案：**
1. 確認 PostgreSQL 服務正在運行
2. 檢查 `server/.env` 中的 `DATABASE_URL` 是否正確
3. 確認資料庫已建立

### 問題 3: Redis 連接失敗

**解決方案：**
1. 確認 Redis 服務正在運行：`redis-server`
2. 檢查 `server/.env` 中的 `REDIS_URL` 是否正確

### 問題 4: 前端樣式問題

**解決方案：**
```bash
cd client
npm install tailwindcss autoprefixer postcss
```

## 開發工具

### 資料庫管理
```bash
# 執行遷移
npm run db:migrate

# 回滾最後一個遷移
npm run db:rollback

# 重置資料庫
npm run db:reset
```

### 測試
```bash
# 後端測試
cd server && npm test

# 前端測試
cd client && npm test
```

### 建置
```bash
# 建置前端
cd client && npm run build

# 建置後端
cd server && npm run build
```

## 驗證設定

建立一個簡單的驗證腳本來檢查設定是否正確：

```bash
node verify-setup.js
```

這個腳本會檢查：
- ✅ Node.js 版本
- ✅ 依賴項目安裝
- ✅ 環境變數配置
- ✅ 資料庫連接
- ✅ Redis 連接

## 下一步

設定完成後，您可以：

1. 訪問 http://localhost:3000 查看前端應用
2. 訪問 http://localhost:5000/health 檢查後端 API
3. 開始開發新功能
4. 查看 README.md 了解更多功能說明

如有任何問題，請檢查控制台輸出的錯誤訊息。