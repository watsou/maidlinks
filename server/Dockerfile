# 使用官方 Node.js 18 Alpine 映像
FROM node:18-alpine

# 設置工作目錄
WORKDIR /app

# 安裝系統依賴
RUN apk add --no-cache \
    python3 \
    make \
    g++ \
    postgresql-client \
    curl

# 複製 package.json 和 package-lock.json
COPY package*.json ./

# 安裝 Node.js 依賴
RUN npm ci --only=production && npm cache clean --force

# 複製源代碼
COPY . .

# 構建 TypeScript
RUN npm run build

# 創建必要的目錄
RUN mkdir -p /app/uploads /app/logs

# 設置文件權限
RUN chown -R node:node /app

# 切換到非 root 用戶
USER node

# 暴露端口
EXPOSE 3001

# 健康檢查
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:3001/api/health || exit 1

# 啟動應用
CMD ["npm", "start"]