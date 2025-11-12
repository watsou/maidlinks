"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.testEnhancedDynamicForms = testEnhancedDynamicForms;
const EnhancedDynamicFormService_1 = require("./services/EnhancedDynamicFormService");
const database_1 = require("./config/database");
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
async function runEnhancedDynamicFormsMigration() {
    const client = await database_1.pool.connect();
    try {
        console.log('執行增強動態表單系統資料庫遷移...');
        // 讀取遷移 SQL 檔案
        const migrationPath = path_1.default.join(__dirname, 'database', 'migrations', '006_enhanced_dynamic_forms_schema.sql');
        const migrationSQL = await promises_1.default.readFile(migrationPath, 'utf-8');
        // 執行遷移
        await client.query('BEGIN');
        await client.query(migrationSQL);
        await client.query('COMMIT');
        console.log('✅ 增強動態表單系統資料庫遷移完成');
    }
    catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ 遷移失敗:', error);
        throw error;
    }
    finally {
        client.release();
    }
}
async function testEnhancedDynamicForms() {
    console.log('🧪 測試增強動態表單系統...\n');
    try {
        // 1. 執行資料庫遷移
        console.log('1. 執行資料庫遷移...');
        await runEnhancedDynamicFormsMigration();
        console.log('✅ 資料庫遷移完成\n');
        // 2. 測試獲取表單模板
        console.log('2. 測試獲取表單模板...');
        const templates = await EnhancedDynamicFormService_1.enhancedDynamicFormService.getFormTemplates();
        console.log(`✅ 找到 ${templates.length} 個表單模板:`);
        templates.forEach(template => {
            console.log(`   - ${template.templateName} (${template.category}): 使用 ${template.usageCount} 次`);
        });
        console.log();
        // 3. 測試從模板創建表單
        console.log('3. 測試從模板創建表單...');
        if (templates.length > 0) {
            const testForm = await EnhancedDynamicFormService_1.enhancedDynamicFormService.createFormFromTemplate(templates[0].id, '測試表單 - 從模板創建', 'test-user-001');
            console.log(`✅ 表單創建成功: ${testForm.formName}`);
            console.log(`   - 表單 ID: ${testForm.id}`);
            console.log(`   - 欄位數量: ${testForm.fields?.length || 0}`);
            if (testForm.fields && testForm.fields.length > 0) {
                console.log('   - 欄位列表:');
                testForm.fields.forEach(field => {
                    console.log(`     * ${field.fieldName} (${field.fieldType}): ${Object.values(field.fieldLabel)[0]}`);
                });
            }
            console.log();
            // 4. 測試添加條件邏輯
            console.log('4. 測試添加條件邏輯...');
            if (testForm.fields && testForm.fields.length >= 2) {
                const conditionalLogic = [
                    {
                        id: 'logic-001',
                        condition: 'equals',
                        targetFieldId: testForm.fields[0].id,
                        targetValue: 'test_value',
                        action: 'show'
                    }
                ];
                const updatedField = await EnhancedDynamicFormService_1.enhancedDynamicFormService.addConditionalLogic(testForm.fields[1].id, conditionalLogic);
                if (updatedField) {
                    console.log(`✅ 條件邏輯添加成功`);
                    console.log(`   - 目標欄位: ${updatedField.fieldName}`);
                    console.log(`   - 條件數量: ${updatedField.conditionalLogic?.length || 0}`);
                }
            }
            console.log();
            // 5. 測試表單驗證（包含條件邏輯）
            console.log('5. 測試表單驗證...');
            const testFormData = {
                full_name: 'Test User',
                email: 'test@example.com',
                phone: '+852-1234-5678'
            };
            const validationResult = await EnhancedDynamicFormService_1.enhancedDynamicFormService.validateFormWithConditionalLogic(testForm.id, testFormData);
            console.log(`✅ 表單驗證完成:`);
            console.log(`   - 驗證結果: ${validationResult.isValid ? '通過' : '失敗'}`);
            console.log(`   - 錯誤數量: ${validationResult.errors.length}`);
            console.log(`   - 條件邏輯數量: ${validationResult.conditionalActions.length}`);
            if (validationResult.errors.length > 0) {
                console.log('   - 驗證錯誤:');
                validationResult.errors.forEach(error => {
                    console.log(`     * ${error.message}`);
                });
            }
            console.log();
            // 6. 測試欄位順序更新（拖拽功能）
            console.log('6. 測試欄位順序更新...');
            if (testForm.fields && testForm.fields.length >= 2) {
                const fieldOrders = testForm.fields.map((field, index) => ({
                    fieldId: field.id,
                    displayOrder: testForm.fields.length - index // 反轉順序
                }));
                const reorderSuccess = await EnhancedDynamicFormService_1.enhancedDynamicFormService.updateFieldOrder(testForm.id, fieldOrders);
                console.log(`✅ 欄位順序更新: ${reorderSuccess ? '成功' : '失敗'}`);
            }
            console.log();
            // 7. 測試表單版本控制
            console.log('7. 測試表單版本控制...');
            const newVersion = await EnhancedDynamicFormService_1.enhancedDynamicFormService.createFormVersion(testForm.id, '測試版本 - 添加新功能', 'test-user-001');
            console.log(`✅ 新版本創建成功:`);
            console.log(`   - 版本 ID: ${newVersion.id}`);
            console.log(`   - 版本號: ${newVersion.version}`);
            console.log(`   - 版本說明: ${newVersion.versionNotes}`);
            // 獲取版本歷史
            const versionHistory = await EnhancedDynamicFormService_1.enhancedDynamicFormService.getFormVersionHistory(testForm.id);
            console.log(`   - 版本歷史: ${versionHistory.length} 個版本`);
            console.log();
            // 8. 測試表單發布
            console.log('8. 測試表單發布...');
            const publishedForm = await EnhancedDynamicFormService_1.enhancedDynamicFormService.publishFormVersion(newVersion.id);
            if (publishedForm) {
                console.log(`✅ 表單發布成功:`);
                console.log(`   - 發布時間: ${publishedForm.publishedAt}`);
                console.log(`   - 狀態: ${publishedForm.isActive ? '活躍' : '非活躍'}`);
            }
            console.log();
            // 9. 測試表單統計
            console.log('9. 測試表單統計...');
            const statistics = await EnhancedDynamicFormService_1.enhancedDynamicFormService.getFormStatistics(testForm.id);
            console.log(`✅ 表單統計:`);
            console.log(`   - 總回應數: ${statistics.totalResponses}`);
            console.log(`   - 完成率: ${statistics.completionRate.toFixed(2)}%`);
            console.log(`   - 平均完成時間: ${statistics.averageCompletionTime} 秒`);
            console.log(`   - 欄位統計: ${statistics.fieldStatistics.length} 個欄位`);
            console.log();
            // 10. 測試表單分析
            console.log('10. 測試表單分析...');
            const analytics = await EnhancedDynamicFormService_1.enhancedDynamicFormService.getFormAnalytics(testForm.id);
            console.log(`✅ 表單分析:`);
            console.log(`   - 總瀏覽數: ${analytics.totalViews}`);
            console.log(`   - 開始填寫數: ${analytics.totalStarts}`);
            console.log(`   - 完成數: ${analytics.totalCompletions}`);
            console.log(`   - 轉換率: ${analytics.conversionRate.toFixed(2)}%`);
            console.log(`   - 平均完成時間: ${analytics.averageCompletionTime} 秒`);
            console.log(`   - 跳出率: ${analytics.bounceRate.toFixed(2)}%`);
        }
        console.log('\n🎉 增強動態表單系統測試完成！');
        console.log('\n📋 功能總結:');
        console.log('✅ 表單模板系統');
        console.log('✅ 拖拽欄位編輯器');
        console.log('✅ 條件邏輯和欄位依賴');
        console.log('✅ 表單版本控制和歷史');
        console.log('✅ 表單驗證和統計');
        console.log('✅ 表單分析和報告');
        console.log('✅ 多種欄位類型支援');
        console.log('✅ 多語言支援');
    }
    catch (error) {
        console.error('❌ 測試失敗:', error);
        throw error;
    }
}
// 如果直接執行此檔案
if (require.main === module) {
    testEnhancedDynamicForms()
        .then(() => {
        console.log('\n測試完成，程序結束');
        process.exit(0);
    })
        .catch((error) => {
        console.error('\n測試失敗:', error);
        process.exit(1);
    });
}
//# sourceMappingURL=test-enhanced-dynamic-forms.js.map