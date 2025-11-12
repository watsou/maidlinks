#!/bin/bash

echo "🚀 開始安裝外傭中介平台..."

# 檢查 Node.js 版本
echo "📋 檢查 Node.js 版本..."
node_version=$(node --version 2>/dev/null)
if [ $? -ne 0 ]; then
    echo "❌ 未找到 Node.js，請先安裝 Node.js 16 或更高版本"
    exit 1
fi

echo "✅ Node.js 版本: $node_version"

# 安裝根目錄依賴
echo "📦 安裝根目錄依賴..."
npm install

# 安裝前端依賴
echo "📦 安裝前端依賴..."
cd client
npm cache clean --force
npm install

if [ $? -ne 0 ]; then
    echo "⚠️  npm install 失敗，嘗試清除快取重新安裝..."
    rm -rf node_modules package-lock.json
    npm install
fi

# 安裝後端依賴
echo "📦 安裝後端依賴..."
cd ../server
npm install

# 回到根目錄
cd ..

# 複製環境變數範本
echo "⚙️  設定環境變數..."
if [ ! -f "server/.env" ]; then
    cp server/.env.example server/.env
    echo "✅ 已建立 server/.env"
fi

if [ ! -f "client/.env" ]; then
    cp client/.env.example client/.env
    echo "✅ 已建立 client/.env"
fi

echo ""
echo "🎉 安裝完成！"
echo ""
echo "📋 下一步："
echo "1. 編輯 server/.env 設定資料庫連接"
echo "2. 執行 'npm run dev' 啟動開發伺服器"
echo "3. 開啟 http://localhost:3000 查看前端"
echo "4. 開啟 http://localhost:5000/health 檢查後端"
echo ""