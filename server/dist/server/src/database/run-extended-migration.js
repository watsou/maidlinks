"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runExtendedMigration = runExtendedMigration;
exports.validateExtendedMigration = validateExtendedMigration;
const database_1 = require("../config/database");
const fs_1 = require("fs");
const path_1 = require("path");
/**
 * 執行擴展功能的資料庫遷移
 */
async function runExtendedMigration() {
    try {
        console.log('開始執行擴展功能資料庫遷移...');
        // 讀取遷移 SQL 檔案
        const migrationPath = (0, path_1.join)(__dirname, 'migrations', '003_extended_features_schema.sql');
        const migrationSQL = (0, fs_1.readFileSync)(migrationPath, 'utf8');
        // 執行遷移
        await database_1.db.query(migrationSQL);
        console.log('✅ 擴展功能資料庫遷移完成');
        console.log('新增的功能包括：');
        console.log('- AI 性格分析系統');
        console.log('- 動態表單管理');
        console.log('- 多語言內容管理');
        console.log('- IP 地理定位記錄');
        console.log('- 用戶位置歷史追蹤');
    }
    catch (error) {
        console.error('❌ 資料庫遷移失敗:', error);
        throw error;
    }
}
/**
 * 驗證遷移是否成功
 */
async function validateExtendedMigration() {
    try {
        console.log('驗證擴展功能資料庫遷移...');
        // 檢查新增的表是否存在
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
            const result = await database_1.db.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = $1
        )
      `, [table]);
            if (!result.rows[0].exists) {
                console.error(`❌ 表 ${table} 不存在`);
                return false;
            }
        }
        // 檢查新增的欄位是否存在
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
            const result = await database_1.db.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.columns 
          WHERE table_name = $1 AND column_name = $2
        )
      `, [table, column]);
            if (!result.rows[0].exists) {
                console.error(`❌ 欄位 ${table}.${column} 不存在`);
                return false;
            }
        }
        // 檢查預設資料是否插入
        const languageCount = await database_1.db.query('SELECT COUNT(*) FROM supported_languages');
        if (parseInt(languageCount.rows[0].count) === 0) {
            console.error('❌ 預設語言資料未插入');
            return false;
        }
        const compatibilityCount = await database_1.db.query('SELECT COUNT(*) FROM personality_compatibility_rules');
        if (parseInt(compatibilityCount.rows[0].count) === 0) {
            console.error('❌ 性格相容性規則未插入');
            return false;
        }
        const contentCount = await database_1.db.query('SELECT COUNT(*) FROM multilingual_contents');
        if (parseInt(contentCount.rows[0].count) === 0) {
            console.error('❌ 多語言內容未插入');
            return false;
        }
        console.log('✅ 擴展功能資料庫遷移驗證成功');
        return true;
    }
    catch (error) {
        console.error('❌ 遷移驗證失敗:', error);
        return false;
    }
}
/**
 * 如果直接執行此檔案，則運行遷移
 */
if (require.main === module) {
    (async () => {
        try {
            await runExtendedMigration();
            const isValid = await validateExtendedMigration();
            if (isValid) {
                console.log('🎉 擴展功能資料庫遷移完全成功！');
                process.exit(0);
            }
            else {
                console.error('❌ 遷移驗證失敗');
                process.exit(1);
            }
        }
        catch (error) {
            console.error('❌ 遷移過程發生錯誤:', error);
            process.exit(1);
        }
    })();
}
//# sourceMappingURL=run-extended-migration.js.map