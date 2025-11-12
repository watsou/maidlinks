# 多階段構建 - 構建階段
FROM node:18-alpine as build

# 設置工作目錄
WORKDIR /app

# 複製 package.json 和 package-lock.json
COPY package*.json ./

# 安裝依賴
RUN npm ci --silent

# 複製源代碼
COPY . .

# 構建參數
ARG REACT_APP_API_URL
ARG REACT_APP_ENV=uat

# 設置環境變量
ENV REACT_APP_API_URL=$REACT_APP_API_URL
ENV REACT_APP_ENV=$REACT_APP_ENV

# 構建應用
RUN npm run build

# 生產階段 - 使用 Nginx 服務靜態文件
FROM nginx:alpine

# 複製自定義 Nginx 配置
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 複製構建的應用到 Nginx 目錄
COPY --from=build /app/build /usr/share/nginx/html

# 暴露端口
EXPOSE 80

# 啟動 Nginx
CMD ["nginx", "-g", "daemon off;"]