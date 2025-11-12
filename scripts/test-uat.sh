#!/bin/bash

# UAT 測試腳本
# 使用方法: ./scripts/test-uat.sh

set -e

echo "🧪 開始 UAT 環境測試..."

# 顏色定義
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 配置
BASE_URL="http://localhost:3001"
CLIENT_URL="http://localhost:3000"
TEST_RESULTS_FILE="uat-test-results.json"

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

print_test() {
    echo -e "${BLUE}[TEST]${NC} $1"
}

# 初始化測試結果
init_test_results() {
    cat > $TEST_RESULTS_FILE << EOF
{
  "timestamp": "$(date -u +"%Y-%m-%dT%H:%M:%SZ")",
  "environment": "UAT",
  "tests": {
    "health_checks": {},
    "api_endpoints": {},
    "database_tests": {},
    "file_upload_tests": {},
    "authentication_tests": {},
    "performance_tests": {}
  },
  "summary": {
    "total": 0,
    "passed": 0,
    "failed": 0,
    "warnings": 0
  }
}
EOF
}

# 更新測試結果
update_test_result() {
    local category=$1
    local test_name=$2
    local status=$3
    local message=$4
    local response_time=${5:-0}
    
    # 使用 jq 更新 JSON（如果沒有 jq，則跳過）
    if command -v jq &> /dev/null; then
        jq --arg cat "$category" --arg test "$test_name" --arg status "$status" --arg msg "$message" --argjson time "$response_time" \
           '.tests[$cat][$test] = {"status": $status, "message": $msg, "response_time": $time}' \
           $TEST_RESULTS_FILE > tmp.json && mv tmp.json $TEST_RESULTS_FILE
    fi
}

# 健康檢查測試
test_health_checks() {
    print_test "執行健康檢查測試..."
    
    # 基本健康檢查
    print_message "測試基本健康檢查..."
    start_time=$(date +%s%N)
    if response=$(curl -s -w "%{http_code}" -o /tmp/health_response "$BASE_URL/api/health"); then
        end_time=$(date +%s%N)
        response_time=$(( (end_time - start_time) / 1000000 ))
        
        if [ "$response" = "200" ]; then
            print_message "✅ 基本健康檢查通過 (${response_time}ms)"
            update_test_result "health_checks" "basic" "passed" "Health check successful" $response_time
        else
            print_error "❌ 基本健康檢查失敗 - HTTP $response"
            update_test_result "health_checks" "basic" "failed" "HTTP $response" $response_time
        fi
    else
        print_error "❌ 基本健康檢查連接失敗"
        update_test_result "health_checks" "basic" "failed" "Connection failed" 0
    fi
    
    # 詳細健康檢查
    print_message "測試詳細健康檢查..."
    start_time=$(date +%s%N)
    if response=$(curl -s -w "%{http_code}" -o /tmp/health_detailed_response "$BASE_URL/api/health/detailed"); then
        end_time=$(date +%s%N)
        response_time=$(( (end_time - start_time) / 1000000 ))
        
        if [ "$response" = "200" ]; then
            print_message "✅ 詳細健康檢查通過 (${response_time}ms)"
            update_test_result "health_checks" "detailed" "passed" "Detailed health check successful" $response_time
        else
            print_warning "⚠️  詳細健康檢查失敗 - HTTP $response"
            update_test_result "health_checks" "detailed" "warning" "HTTP $response" $response_time
        fi
    else
        print_warning "⚠️  詳細健康檢查連接失敗"
        update_test_result "health_checks" "detailed" "warning" "Connection failed" 0
    fi
    
    # 數據庫健康檢查
    print_message "測試數據庫健康檢查..."
    start_time=$(date +%s%N)
    if response=$(curl -s -w "%{http_code}" -o /tmp/health_db_response "$BASE_URL/api/health/database"); then
        end_time=$(date +%s%N)
        response_time=$(( (end_time - start_time) / 1000000 ))
        
        if [ "$response" = "200" ]; then
            print_message "✅ 數據庫健康檢查通過 (${response_time}ms)"
            update_test_result "health_checks" "database" "passed" "Database health check successful" $response_time
        else
            print_error "❌ 數據庫健康檢查失敗 - HTTP $response"
            update_test_result "health_checks" "database" "failed" "HTTP $response" $response_time
        fi
    else
        print_error "❌ 數據庫健康檢查連接失敗"
        update_test_result "health_checks" "database" "failed" "Connection failed" 0
    fi
}

# API 端點測試
test_api_endpoints() {
    print_test "執行 API 端點測試..."
    
    # 測試支援的文件類型端點
    print_message "測試 OCR 支援的文件類型..."
    start_time=$(date +%s%N)
    if response=$(curl -s -w "%{http_code}" -o /tmp/ocr_types_response "$BASE_URL/api/ocr/supported-types"); then
        end_time=$(date +%s%N)
        response_time=$(( (end_time - start_time) / 1000000 ))
        
        if [ "$response" = "200" ]; then
            print_message "✅ OCR 支援類型端點正常 (${response_time}ms)"
            update_test_result "api_endpoints" "ocr_types" "passed" "OCR types endpoint working" $response_time
        else
            print_warning "⚠️  OCR 支援類型端點異常 - HTTP $response"
            update_test_result "api_endpoints" "ocr_types" "warning" "HTTP $response" $response_time
        fi
    else
        print_warning "⚠️  OCR 支援類型端點連接失敗"
        update_test_result "api_endpoints" "ocr_types" "warning" "Connection failed" 0
    fi
    
    # 測試動態表單欄位類型端點
    print_message "測試動態表單欄位類型..."
    start_time=$(date +%s%N)
    if response=$(curl -s -w "%{http_code}" -o /tmp/form_types_response "$BASE_URL/api/enhanced-forms/field-types"); then
        end_time=$(date +%s%N)
        response_time=$(( (end_time - start_time) / 1000000 ))
        
        if [ "$response" = "200" ]; then
            print_message "✅ 動態表單欄位類型端點正常 (${response_time}ms)"
            update_test_result "api_endpoints" "form_field_types" "passed" "Form field types endpoint working" $response_time
        else
            print_warning "⚠️  動態表單欄位類型端點異常 - HTTP $response"
            update_test_result "api_endpoints" "form_field_types" "warning" "HTTP $response" $response_time
        fi
    else
        print_warning "⚠️  動態表單欄位類型端點連接失敗"
        update_test_result "api_endpoints" "form_field_types" "warning" "Connection failed" 0
    fi
    
    # 測試表單模板端點
    print_message "測試表單模板端點..."
    start_time=$(date +%s%N)
    if response=$(curl -s -w "%{http_code}" -o /tmp/form_templates_response "$BASE_URL/api/enhanced-forms/templates"); then
        end_time=$(date +%s%N)
        response_time=$(( (end_time - start_time) / 1000000 ))
        
        if [ "$response" = "200" ]; then
            print_message "✅ 表單模板端點正常 (${response_time}ms)"
            update_test_result "api_endpoints" "form_templates" "passed" "Form templates endpoint working" $response_time
        else
            print_warning "⚠️  表單模板端點異常 - HTTP $response"
            update_test_result "api_endpoints" "form_templates" "warning" "HTTP $response" $response_time
        fi
    else
        print_warning "⚠️  表單模板端點連接失敗"
        update_test_result "api_endpoints" "form_templates" "warning" "Connection failed" 0
    fi
}

# 數據庫測試
test_database() {
    print_test "執行數據庫測試..."
    
    # 檢查主要表是否存在
    print_message "檢查數據庫表結構..."
    
    if [ -f ".env.uat" ]; then
        export $(cat .env.uat | grep -v '^#' | xargs)
    fi
    
    if command -v psql &> /dev/null && [ -n "$DATABASE_URL" ]; then
        # 檢查用戶表
        if psql "$DATABASE_URL" -c "SELECT COUNT(*) FROM users;" >/dev/null 2>&1; then
            print_message "✅ users 表存在"
            update_test_result "database_tests" "users_table" "passed" "Users table exists"
        else
            print_error "❌ users 表不存在"
            update_test_result "database_tests" "users_table" "failed" "Users table missing"
        fi
        
        # 檢查文件表
        if psql "$DATABASE_URL" -c "SELECT COUNT(*) FROM documents;" >/dev/null 2>&1; then
            print_message "✅ documents 表存在"
            update_test_result "database_tests" "documents_table" "passed" "Documents table exists"
        else
            print_error "❌ documents 表不存在"
            update_test_result "database_tests" "documents_table" "failed" "Documents table missing"
        fi
        
        # 檢查動態表單表
        if psql "$DATABASE_URL" -c "SELECT COUNT(*) FROM dynamic_forms;" >/dev/null 2>&1; then
            print_message "✅ dynamic_forms 表存在"
            update_test_result "database_tests" "dynamic_forms_table" "passed" "Dynamic forms table exists"
        else
            print_error "❌ dynamic_forms 表不存在"
            update_test_result "database_tests" "dynamic_forms_table" "failed" "Dynamic forms table missing"
        fi
        
        # 檢查地理圍欄表
        if psql "$DATABASE_URL" -c "SELECT COUNT(*) FROM geofence_zones;" >/dev/null 2>&1; then
            print_message "✅ geofence_zones 表存在"
            update_test_result "database_tests" "geofence_zones_table" "passed" "Geofence zones table exists"
        else
            print_warning "⚠️  geofence_zones 表不存在"
            update_test_result "database_tests" "geofence_zones_table" "warning" "Geofence zones table missing"
        fi
        
    else
        print_warning "⚠️  跳過數據庫測試（psql 不可用或 DATABASE_URL 未設置）"
        update_test_result "database_tests" "connection" "warning" "Database testing skipped"
    fi
}

# 性能測試
test_performance() {
    print_test "執行性能測試..."
    
    # 測試 API 響應時間
    print_message "測試 API 響應時間..."
    
    total_time=0
    test_count=5
    
    for i in $(seq 1 $test_count); do
        start_time=$(date +%s%N)
        curl -s "$BASE_URL/api/health" >/dev/null
        end_time=$(date +%s%N)
        response_time=$(( (end_time - start_time) / 1000000 ))
        total_time=$((total_time + response_time))
    done
    
    avg_response_time=$((total_time / test_count))
    
    if [ $avg_response_time -lt 500 ]; then
        print_message "✅ API 平均響應時間: ${avg_response_time}ms (良好)"
        update_test_result "performance_tests" "api_response_time" "passed" "Average response time: ${avg_response_time}ms" $avg_response_time
    elif [ $avg_response_time -lt 1000 ]; then
        print_warning "⚠️  API 平均響應時間: ${avg_response_time}ms (可接受)"
        update_test_result "performance_tests" "api_response_time" "warning" "Average response time: ${avg_response_time}ms" $avg_response_time
    else
        print_error "❌ API 平均響應時間: ${avg_response_time}ms (過慢)"
        update_test_result "performance_tests" "api_response_time" "failed" "Average response time: ${avg_response_time}ms" $avg_response_time
    fi
}

# 前端測試
test_frontend() {
    print_test "執行前端測試..."
    
    # 檢查前端是否可訪問
    print_message "測試前端可訪問性..."
    start_time=$(date +%s%N)
    if response=$(curl -s -w "%{http_code}" -o /tmp/frontend_response "$CLIENT_URL"); then
        end_time=$(date +%s%N)
        response_time=$(( (end_time - start_time) / 1000000 ))
        
        if [ "$response" = "200" ]; then
            print_message "✅ 前端可正常訪問 (${response_time}ms)"
            update_test_result "frontend_tests" "accessibility" "passed" "Frontend accessible" $response_time
        else
            print_error "❌ 前端訪問失敗 - HTTP $response"
            update_test_result "frontend_tests" "accessibility" "failed" "HTTP $response" $response_time
        fi
    else
        print_error "❌ 前端連接失敗"
        update_test_result "frontend_tests" "accessibility" "failed" "Connection failed" 0
    fi
}

# 生成測試報告
generate_report() {
    print_message "生成測試報告..."
    
    if command -v jq &> /dev/null; then
        # 計算測試統計
        total_tests=$(jq '[.tests | to_entries[] | .value | to_entries[]] | length' $TEST_RESULTS_FILE)
        passed_tests=$(jq '[.tests | to_entries[] | .value | to_entries[] | select(.value.status == "passed")] | length' $TEST_RESULTS_FILE)
        failed_tests=$(jq '[.tests | to_entries[] | .value | to_entries[] | select(.value.status == "failed")] | length' $TEST_RESULTS_FILE)
        warning_tests=$(jq '[.tests | to_entries[] | .value | to_entries[] | select(.value.status == "warning")] | length' $TEST_RESULTS_FILE)
        
        # 更新統計
        jq --argjson total "$total_tests" --argjson passed "$passed_tests" --argjson failed "$failed_tests" --argjson warnings "$warning_tests" \
           '.summary = {"total": $total, "passed": $passed, "failed": $failed, "warnings": $warnings}' \
           $TEST_RESULTS_FILE > tmp.json && mv tmp.json $TEST_RESULTS_FILE
        
        print_message "📊 測試統計:"
        print_message "   總測試數: $total_tests"
        print_message "   通過: $passed_tests"
        print_message "   失敗: $failed_tests"
        print_message "   警告: $warning_tests"
        
        if [ $failed_tests -eq 0 ]; then
            print_message "✅ 所有關鍵測試通過！"
        else
            print_error "❌ 有 $failed_tests 個測試失敗"
        fi
        
        print_message "📄 詳細測試報告已保存到: $TEST_RESULTS_FILE"
    else
        print_warning "jq 未安裝，跳過統計計算"
    fi
}

# 主要測試流程
main() {
    print_message "開始 UAT 環境測試"
    
    init_test_results
    test_health_checks
    test_api_endpoints
    test_database
    test_performance
    test_frontend
    generate_report
    
    print_message "🎉 UAT 測試完成！"
}

# 執行主流程
main "$@"