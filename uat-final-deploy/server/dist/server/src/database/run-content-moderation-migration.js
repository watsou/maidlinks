"use strict";
/**
 * 執行內容審核系統資料庫遷移
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = require("../config/database");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
async function runMigration() {
    try {
        console.log('開始執行內容審核系統資料庫遷移...\n');
        // 讀取遷移 SQL 檔案
        const migrationPath = path.join(__dirname, 'migrations', '008_content_moderation_schema.sql');
        const migrationSQL = fs.readFileSync(migrationPath, 'utf-8');
        // 執行遷移
        console.log('執行 SQL 遷移...');
        await database_1.db.query(migrationSQL);
        console.log('✓ SQL 遷移執行成功\n');
        // 驗證資料表是否創建成功
        console.log('驗證資料表...');
        const tables = ['message_reports', 'moderation_rules', 'moderation_logs'];
        for (const table of tables) {
            const result = await database_1.db.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = $1
        );
      `, [table]);
            const exists = result.rows[0].exists;
            console.log(`  ${table}: ${exists ? '✓ 已創建' : '✗ 未找到'}`);
        }
        // 檢查預設審核規則
        console.log('\n檢查預設審核規則...');
        const rulesResult = await database_1.db.query(`
      SELECT rule_type, word_text, severity, is_active
      FROM moderation_rules
      WHERE is_active = true
      ORDER BY severity DESC, word_text
    `);
        console.log(`  找到 ${rulesResult.rows.length} 條預設規則:`);
        rulesResult.rows.forEach(rule => {
            console.log(`    - ${rule.word_text} (${rule.rule_type}, ${rule.severity})`);
        });
        console.log('\n✓ 內容審核系統資料庫遷移完成！');
        process.exit(0);
    }
    catch (error) {
        console.error('✗ 遷移失敗:', error);
        process.exit(1);
    }
}
// 執行遷移
runMigration();
//# sourceMappingURL=run-content-moderation-migration.js.map