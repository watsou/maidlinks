# 外傭中介平台 UAT 部署指南

## 📋 部署前檢查清單

### 1. 環境準備
- [ ] Node.js 18+ 已安裝
- [ ] PostgreSQL 14+ 已安裝並運行
- [ ] Redis 已安裝並運行（可選，用於緩存）
- [ ] SSL 證書已準備（生產環境）
- [ ] 域名已配置並指向服務器

### 2. 數據庫準備
- [ ] 創建 UAT 數據庫
- [ ] 配置數據庫用戶權限
- [ ] 執行所有數據庫遷移
- [ ] 導入測試數據

### 3. 環境變量配置
- [ ] 複製並配置 `.env.uat` 文件
- [ ] 設置數據庫連接字符串
- [ ] 配置第三方服務 API 密鑰
- [ ] 設置安全密鑰和 JWT 秘鑰

## 🚀 快速部署步驟

### 步驟 1: 克隆項目並安裝依賴

```bash
# 克隆項目
git clone <your-repository-url>
cd domestic-helper-platform

# 安裝服務端依賴
cd server
npm install

# 安裝客戶端依賴
cd ../client
npm install
```

### 步驟 2: 配置環境變量

```bash
# 複製環境變量模板
cp .env.example .env.uat

# 編輯 UAT 環境配置
nano .env.uat
```

### 步驟 3: 設置數據庫

```bash
# 創建數據庫
createdb domestic_helper_uat

# 執行數據庫遷移
cd server
npm run migrate:uat

# 導入測試數據
npm run seed:uat
```

### 步驟 4: 構建和啟動應用

```bash
# 構建客戶端
cd client
npm run build:uat

# 啟動服務端
cd ../server
npm run start:uat
```

## 🔧 詳細配置說明

### 環境變量配置 (.env.uat)

```env
# 應用配置
NODE_ENV=uat
PORT=3001
CLIENT_PORT=3000

# 數據庫配置
DATABASE_URL=postgresql://username:password@localhost:5432/domestic_helper_uat
DB_HOST=localhost
DB_PORT=5432
DB_NAME=domestic_helper_uat
DB_USER=your_db_user
DB_PASSWORD=your_db_password

# JWT 配置
JWT_SECRET=your-super-secret-jwt-key-for-uat
JWT_EXPIRES_IN=7d

# 第三方服務配置
WHATSAPP_API_URL=https://api.whatsapp.com/send
FACEBOOK_APP_ID=your_facebook_app_id
FACEBOOK_APP_SECRET=your_facebook_app_secret

# 文件上傳配置
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760
ALLOWED_FILE_TYPES=image/jpeg,image/png,image/webp,application/pdf

# 郵件服務配置
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Redis 配置（可選）
REDIS_URL=redis://localhost:6379

# 安全配置
CORS_ORIGIN=https://your-uat-domain.com
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# 監控配置
LOG_LEVEL=info
ENABLE_MONITORING=true
```

### Nginx 配置 (nginx.conf)

```nginx
server {
    listen 80;
    server_name your-uat-domain.com;
    
    # 重定向到 HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-uat-domain.com;
    
    # SSL 配置
    ssl_certificate /path/to/your/certificate.crt;
    ssl_certificate_key /path/to/your/private.key;
    
    # 客戶端靜態文件
    location / {
        root /path/to/client/build;
        try_files $uri $uri/ /index.html;
        
        # 緩存靜態資源
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }
    
    # API 代理
    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
    
    # 文件上傳大小限制
    client_max_body_size 10M;
}
```

## 📊 監控和日誌

### PM2 配置 (ecosystem.config.js)

```javascript
module.exports = {
  apps: [{
    name: 'domestic-helper-uat',
    script: './dist/index.js',
    cwd: './server',
    instances: 2,
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'uat',
      PORT: 3001
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true,
    max_memory_restart: '1G',
    node_args: '--max_old_space_size=1024'
  }]
};
```

### 健康檢查端點

應用已包含以下健康檢查端點：

- `GET /api/health` - 基本健康檢查
- `GET /api/health/detailed` - 詳細健康檢查（包含數據庫連接）
- `GET /api/health/database` - 數據庫連接檢查

## 🧪 測試數據和用戶

### 測試用戶賬號

```javascript
// 僱主測試賬號
{
  phone: "+852-1234-5678",
  userType: "employer",
  isVerified: true
}

// 外傭測試賬號
{
  phone: "+63-987-654-321",
  userType: "helper",
  isVerified: true
}

// 管理員測試賬號
{
  phone: "+852-0000-0001",
  userType: "admin",
  isVerified: true
}
```

### 測試數據腳本

```bash
# 執行測試數據導入
npm run test:seed-data

# 清理測試數據
npm run test:clean-data

# 重置數據庫到初始狀態
npm run test:reset-database
```

## 🔍 UAT 測試檢查項目

### 功能測試
- [ ] 用戶註冊和登入
- [ ] 手機號碼驗證
- [ ] Facebook 登入
- [ ] 個人資料管理
- [ ] 文件上傳和 OCR 識別
- [ ] 搜尋和匹配功能
- [ ] 即時通訊系統
- [ ] 訂閱和付費功能
- [ ] 管理後台功能

### 性能測試
- [ ] 頁面載入時間 < 3 秒
- [ ] API 響應時間 < 500ms
- [ ] 文件上傳功能正常
- [ ] 大量數據處理性能
- [ ] 併發用戶處理能力

### 安全測試
- [ ] SQL 注入防護
- [ ] XSS 攻擊防護
- [ ] CSRF 攻擊防護
- [ ] 文件上傳安全檢查
- [ ] API 速率限制
- [ ] 敏感數據加密

### 兼容性測試
- [ ] Chrome 瀏覽器
- [ ] Firefox 瀏覽器
- [ ] Safari 瀏覽器
- [ ] Edge 瀏覽器
- [ ] 移動設備響應式設計
- [ ] 不同屏幕尺寸適配

## 🚨 故障排除

### 常見問題

1. **數據庫連接失敗**
   ```bash
   # 檢查數據庫狀態
   sudo systemctl status postgresql
   
   # 檢查連接配置
   psql -h localhost -U username -d domestic_helper_uat
   ```

2. **端口被占用**
   ```bash
   # 查找占用端口的進程
   lsof -i :3001
   
   # 終止進程
   kill -9 <PID>
   ```

3. **文件權限問題**
   ```bash
   # 設置正確的文件權限
   chmod -R 755 ./uploads
   chown -R www-data:www-data ./uploads
   ```

4. **內存不足**
   ```bash
   # 檢查內存使用情況
   free -h
   
   # 重啟應用
   pm2 restart domestic-helper-uat
   ```

### 日誌查看

```bash
# 查看應用日誌
pm2 logs domestic-helper-uat

# 查看錯誤日誌
tail -f ./server/logs/err.log

# 查看 Nginx 日誌
tail -f /var/log/nginx/error.log
```

## 📞 支援聯絡

如果在部署過程中遇到問題，請聯絡：

- **技術支援**: tech-support@example.com
- **緊急聯絡**: +852-xxxx-xxxx
- **文檔更新**: 請提交 GitHub Issue

## 📝 部署檢查清單

部署完成後，請確認以下項目：

- [ ] 應用可以正常訪問
- [ ] 數據庫連接正常
- [ ] 所有 API 端點響應正常
- [ ] 文件上傳功能正常
- [ ] 郵件發送功能正常
- [ ] 第三方服務集成正常
- [ ] SSL 證書配置正確
- [ ] 監控和日誌系統運行正常
- [ ] 備份策略已實施
- [ ] 安全配置已檢查

---

**注意**: 這是 UAT 環境部署指南，生產環境部署需要額外的安全和性能配置。