"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = require("./config/database");
const DynamicForm_1 = __importDefault(require("./models/DynamicForm"));
const MultilingualContent_1 = __importDefault(require("./models/MultilingualContent"));
/**
 * 測試擴展功能的資料模型
 */
async function testExtendedFeatures() {
    try {
        console.log('🧪 開始測試擴展功能...');
        // 測試資料庫連接
        console.log('📡 測試資料庫連接...');
        const dbTest = await database_1.db.query('SELECT NOW()');
        console.log('✅ 資料庫連接成功:', dbTest.rows[0].now);
        // 檢查新表是否存在
        console.log('🔍 檢查新增的資料表...');
        const tables = [
            'personality_assessments',
            'personality_compatibility_rules',
            'dynamic_forms',
            'dynamic_form_fields',
            'dynamic_form_responses',
            'supported_languages',
            'multilingual_contents',
            'user_language_preferences',
            'ip_geolocation_records',
            'user_location_history'
        ];
        for (const table of tables) {
            try {
                const result = await database_1.db.query(`SELECT COUNT(*) FROM ${table}`);
                console.log(`✅ 表 ${table} 存在，記錄數: ${result.rows[0].count}`);
            }
            catch (error) {
                console.log(`❌ 表 ${table} 不存在或無法訪問`);
            }
        }
        // 檢查新增的欄位
        console.log('🔍 檢查新增的欄位...');
        const alterations = [
            { table: 'helper_profiles', column: 'personality_type' },
            { table: 'helper_profiles', column: 'personality_traits' },
            { table: 'helper_profiles', column: 'dynamic_form_data' },
            { table: 'helper_profiles', column: 'preferred_work_locations' },
            { table: 'employer_profiles', column: 'personality_preferences' },
            { table: 'employer_profiles', column: 'location_requirements' },
            { table: 'employer_profiles', column: 'dynamic_form_data' }
        ];
        for (const { table, column } of alterations) {
            try {
                const result = await database_1.db.query(`
          SELECT column_name 
          FROM information_schema.columns 
          WHERE table_name = $1 AND column_name = $2
        `, [table, column]);
                if (result.rows.length > 0) {
                    console.log(`✅ 欄位 ${table}.${column} 存在`);
                }
                else {
                    console.log(`❌ 欄位 ${table}.${column} 不存在`);
                }
            }
            catch (error) {
                console.log(`❌ 檢查欄位 ${table}.${column} 時發生錯誤`);
            }
        }
        // 測試模型功能
        console.log('🧪 測試模型功能...');
        // 測試多語言內容模型
        try {
            const languages = await MultilingualContent_1.default.getSupportedLanguages();
            console.log(`✅ 多語言模型測試成功，支援 ${languages.length} 種語言`);
        }
        catch (error) {
            console.log('❌ 多語言模型測試失敗:', error);
        }
        // 測試動態表單模型
        try {
            const forms = await DynamicForm_1.default.getActiveForms();
            console.log(`✅ 動態表單模型測試成功，找到 ${forms.length} 個表單`);
        }
        catch (error) {
            console.log('❌ 動態表單模型測試失敗:', error);
        }
        console.log('🎉 擴展功能測試完成！');
    }
    catch (error) {
        console.error('❌ 測試過程發生錯誤:', error);
    }
    finally {
        // 關閉資料庫連接
        await database_1.db.end();
    }
}
// 執行測試
if (require.main === module) {
    testExtendedFeatures();
}
//# sourceMappingURL=test-extended-features.js.map