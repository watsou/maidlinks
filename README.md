# 外傭中介平台 (Domestic Helper Platform)

一個現代化的外傭中介平台，提供無密碼登入系統，使用 WhatsApp 驗證碼進行身份驗證。

## 功能特色

- 🔐 **無密碼登入** - 使用 WhatsApp 驗證碼進行安全身份驗證
- 👥 **雙用戶類型** - 支援僱主和外傭兩種用戶角色
- 🔍 **智能搜尋** - 多重篩選條件和匹配算法
- 📱 **響應式設計** - 完美支援手機和桌面設備
- 🛡️ **身份驗證** - OCR 自動識別證件確保用戶真實性
- 💬 **即時通訊** - 平台內安全通訊功能

## 技術棧

### 前端
- React 18 + TypeScript
- Tailwind CSS
- React Router
- Axios

### 後端
- Node.js + Express
- TypeScript
- PostgreSQL
- Redis
- JWT Authentication

### 外部服務
- WhatsApp Business API
- Facebook OAuth
- Google Vision API (OCR)
- AWS S3 (檔案儲存)

## 快速開始

### 環境要求
- Node.js 16+
- PostgreSQL 12+
- Redis 6+

### 安裝步驟

1. **複製專案**
```bash
git clone <repository-url>
cd domestic-helper-platform
```

2. **安裝依賴**
```bash
# 安裝根目錄依賴
npm install

# 安裝前端依賴
cd client
npm install

# 安裝後端依賴
cd ../server
npm install

# 返回根目錄
cd ..
```

> **注意**: 如果遇到 TypeScript 或 React 模組找不到的錯誤，請確保在 `client` 目錄中執行了 `npm install`

3. **環境配置**
```bash
# 複製環境變數範本
cp server/.env.example server/.env
cp client/.env.example client/.env

# 編輯環境變數檔案，填入實際配置
```

4. **資料庫設定**
```bash
# 建立 PostgreSQL 資料庫
createdb domestic_helper_platform

# 啟動 Redis 服務
redis-server
```

5. **啟動開發伺服器**
```bash
# 在根目錄執行，同時啟動前後端
npm run dev

# 或分別啟動
npm run server  # 後端 (port 5000)
npm run client  # 前端 (port 3000)
```

## 專案結構

```
domestic-helper-platform/
├── client/                 # React 前端應用
│   ├── src/
│   │   ├── components/     # 可重用組件
│   │   ├── contexts/       # React Context
│   │   ├── pages/          # 頁面組件
│   │   ├── types/          # TypeScript 類型定義
│   │   └── ...
│   └── package.json
├── server/                 # Node.js 後端 API
│   ├── src/
│   │   ├── controllers/    # 控制器
│   │   ├── services/       # 業務邏輯服務
│   │   ├── models/         # 資料模型
│   │   ├── routes/         # API 路由
│   │   ├── middleware/     # 中介軟體
│   │   └── ...
│   └── package.json
├── shared/                 # 共享類型定義
│   └── types/
└── .kiro/specs/           # 專案規格文件
    └── domestic-helper-platform/
        ├── requirements.md
        ├── design.md
        └── tasks.md
```

## API 文件

### 身份驗證
- `POST /api/auth/send-code` - 發送 WhatsApp 驗證碼
- `POST /api/auth/verify-code` - 驗證碼登入
- `POST /api/auth/facebook` - Facebook OAuth 登入
- `POST /api/auth/refresh` - 刷新 JWT token

### 用戶管理
- `GET /api/users/profile` - 獲取用戶檔案
- `PUT /api/users/profile` - 更新用戶檔案
- `POST /api/users/photos` - 上傳照片
- `POST /api/users/documents` - 上傳文件

### 搜尋功能
- `GET /api/search/helpers` - 搜尋外傭
- `GET /api/search/helpers/:id` - 獲取外傭詳細資料

### 通訊功能
- `GET /api/messages/conversations` - 獲取對話列表
- `GET /api/messages/:userId` - 獲取與特定用戶的對話
- `POST /api/messages` - 發送訊息

## 開發指南

### 代碼風格
- 使用 TypeScript 進行類型安全
- 遵循 ESLint 和 Prettier 配置
- 組件使用函數式組件和 Hooks
- 使用 Tailwind CSS 進行樣式設計

### 測試
```bash
# 執行後端測試
cd server && npm test

# 執行前端測試
cd client && npm test
```

### 建置部署
```bash
# 建置前端
cd client && npm run build

# 建置後端
cd server && npm run build

# 啟動生產環境
cd server && npm start
```

## 環境變數說明

### 後端環境變數 (server/.env)
- `DATABASE_URL` - PostgreSQL 連接字串
- `REDIS_URL` - Redis 連接字串
- `JWT_SECRET` - JWT 簽名密鑰
- `WHATSAPP_ACCESS_TOKEN` - WhatsApp Business API token
- `FACEBOOK_APP_SECRET` - Facebook 應用程式密鑰
- `AWS_S3_BUCKET` - AWS S3 儲存桶名稱

### 前端環境變數 (client/.env)
- `REACT_APP_API_URL` - 後端 API 基礎 URL
- `REACT_APP_FACEBOOK_APP_ID` - Facebook 應用程式 ID

## 貢獻指南

1. Fork 專案
2. 建立功能分支 (`git checkout -b feature/amazing-feature`)
3. 提交變更 (`git commit -m 'Add some amazing feature'`)
4. 推送到分支 (`git push origin feature/amazing-feature`)
5. 開啟 Pull Request

## 授權條款

本專案採用 MIT 授權條款 - 詳見 [LICENSE](LICENSE) 檔案

## 聯絡資訊

如有任何問題或建議，請聯絡開發團隊。"# maidlinks" 
