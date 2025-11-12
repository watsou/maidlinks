#!/bin/bash

# UAT 部署腳本
# 使用方法: ./scripts/deploy-uat.sh

set -e

echo "🚀 開始 UAT 環境部署..."

# 顏色定義
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 函數：打印彩色消息
print_message() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 檢查必要的工具
check_requirements() {
    print_message "檢查部署要求..."
    
    if ! command -v node &> /dev/null; then
        print_error "Node.js 未安裝"
        exit 1
    fi
    
    if ! command -v npm &> /dev/null; then
        print_error "npm 未安裝"
        exit 1
    fi
    
    if ! command -v psql &> /dev/null; then
        print_warning "PostgreSQL 客戶端未安裝，跳過數據庫檢查"
    fi
    
    print_message "✅ 要求檢查完成"
}

# 備份當前版本
backup_current() {
    print_message "備份當前版本..."
    
    if [ -d "backup" ]; then
        rm -rf backup
    fi
    
    mkdir -p backup
    
    if [ -d "server/dist" ]; then
        cp -r server/dist backup/
        print_message "✅ 服務端備份完成"
    fi
    
    if [ -d "client/build" ]; then
        cp -r client/build backup/
        print_message "✅ 客戶端備份完成"
    fi
}

# 安裝依賴
install_dependencies() {
    print_message "安裝服務端依賴..."
    cd server
    npm ci --only=production
    cd ..
    
    print_message "安裝客戶端依賴..."
    cd client
    npm ci --only=production
    cd ..
    
    print_message "✅ 依賴安裝完成"
}

# 構建應用
build_application() {
    print_message "構建服務端..."
    cd server
    npm run build
    cd ..
    
    print_message "構建客戶端..."
    cd client
    npm run build
    cd ..
    
    print_message "✅ 應用構建完成"
}

# 數據庫遷移
migrate_database() {
    print_message "執行數據庫遷移..."
    
    if [ -f ".env.uat" ]; then
        export $(cat .env.uat | grep -v '^#' | xargs)
    fi
    
    cd server
    
    # 檢查數據庫連接
    if command -v psql &> /dev/null; then
        if psql "$DATABASE_URL" -c '\q' 2>/dev/null; then
            print_message "數據庫連接正常"
        else
            print_error "數據庫連接失敗"
            exit 1
        fi
    fi
    
    # 執行遷移
    npm run migrate 2>/dev/null || {
        print_warning "遷移腳本不存在，手動執行 SQL 文件"
        
        # 手動執行遷移文件
        for migration in src/database/migrations/*.sql; do
            if [ -f "$migration" ]; then
                print_message "執行遷移: $(basename $migration)"
                psql "$DATABASE_URL" -f "$migration" || print_warning "遷移 $(basename $migration) 可能已執行過"
            fi
        done
    }
    
    cd ..
    print_message "✅ 數據庫遷移完成"
}

# 啟動服務
start_services() {
    print_message "啟動服務..."
    
    # 檢查 PM2 是否安裝
    if ! command -v pm2 &> /dev/null; then
        print_message "安裝 PM2..."
        npm install -g pm2
    fi
    
    # 停止現有服務
    pm2 stop domestic-helper-uat 2>/dev/null || true
    pm2 delete domestic-helper-uat 2>/dev/null || true
    
    # 啟動新服務
    pm2 start ecosystem.config.js --env uat
    pm2 save
    
    print_message "✅ 服務啟動完成"
}

# 健康檢查
health_check() {
    print_message "執行健康檢查..."
    
    # 等待服務啟動
    sleep 10
    
    # 檢查服務狀態
    if curl -f http://localhost:3001/api/health >/dev/null 2>&1; then
        print_message "✅ 服務健康檢查通過"
    else
        print_error "服務健康檢查失敗"
        print_message "查看日誌:"
        pm2 logs domestic-helper-uat --lines 20
        exit 1
    fi
}

# 清理
cleanup() {
    print_message "清理臨時文件..."
    
    # 清理 node_modules 中的緩存
    find . -name "node_modules" -type d -prune -exec rm -rf {} + 2>/dev/null || true
    
    # 清理構建緩存
    rm -rf server/.tsbuildinfo 2>/dev/null || true
    rm -rf client/.eslintcache 2>/dev/null || true
    
    print_message "✅ 清理完成"
}

# 部署後測試
post_deploy_tests() {
    print_message "執行部署後測試..."
    
    # 基本 API 測試
    if curl -f http://localhost:3001/api/health/detailed >/dev/null 2>&1; then
        print_message "✅ 詳細健康檢查通過"
    else
        print_warning "詳細健康檢查失敗"
    fi
    
    # 數據庫連接測試
    if curl -f http://localhost:3001/api/health/database >/dev/null 2>&1; then
        print_message "✅ 數據庫連接測試通過"
    else
        print_warning "數據庫連接測試失敗"
    fi
    
    print_message "✅ 部署後測試完成"
}

# 主要部署流程
main() {
    print_message "開始 UAT 環境部署流程"
    
    check_requirements
    backup_current
    install_dependencies
    build_application
    migrate_database
    start_services
    health_check
    post_deploy_tests
    cleanup
    
    print_message "🎉 UAT 部署完成！"
    print_message "應用地址: http://localhost:3000"
    print_message "API 地址: http://localhost:3001"
    print_message "查看日誌: pm2 logs domestic-helper-uat"
    print_message "查看狀態: pm2 status"
}

# 錯誤處理
trap 'print_error "部署失敗！"; exit 1' ERR

# 執行主流程
main "$@"