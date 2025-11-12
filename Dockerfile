# 多階段構建 Dockerfile
# 階段 1: 構建階段
FROM node:18-alpine AS builder

# 設置工作目錄
WORKDIR /app

# 複製 package.json 和 package-lock.json
COPY package*.json ./
COPY server/package*.json ./server/
COPY client/package*.json ./client/

# 安裝依賴
RUN npm ci --only=production && npm cache clean --force

# 複製源代碼
COPY . .

# 構建客戶端
WORKDIR /app/client
RUN npm ci && npm run build

# 構建服務端
WORKDIR /app/server
RUN npm ci && npm run build

# 階段 2: 生產階段
FROM node:18-alpine AS production

# 安裝必要的系統依賴
RUN apk add --no-cache \
    dumb-init \
    curl \
    && rm -rf /var/cache/apk/*

# 創建非 root 用戶
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nextjs -u 1001

# 設置工作目錄
WORKDIR /app

# 複製構建產物
COPY --from=builder --chown=nextjs:nodejs /app/server/dist ./server/dist
COPY --from=builder --chown=nextjs:nodejs /app/server/node_modules ./server/node_modules
COPY --from=builder --chown=nextjs:nodejs /app/server/package*.json ./server/
COPY --from=builder --chown=nextjs:nodejs /app/client/build ./client/build
COPY --from=builder --chown=nextjs:nodejs /app/shared ./shared

# 創建必要的目錄
RUN mkdir -p logs uploads && \
    chown -R nextjs:nodejs logs uploads

# 切換到非 root 用戶
USER nextjs

# 暴露端口
EXPOSE 5000

# 健康檢查
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:5000/health || exit 1

# 設置環境變數
ENV NODE_ENV=production
ENV PORT=5000

# 使用 dumb-init 作為 PID 1
ENTRYPOINT ["dumb-init", "--"]

# 啟動應用
CMD ["node", "server/dist/index.js"]