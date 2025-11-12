"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.runEnhancedOCRMigration = runEnhancedOCRMigration;
const database_1 = require("../config/database");
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
async function runEnhancedOCRMigration() {
    const client = await database_1.pool.connect();
    try {
        console.log('開始執行增強 OCR 系統資料庫遷移...');
        // 讀取遷移 SQL 檔案
        const migrationPath = path_1.default.join(__dirname, 'migrations', '005_enhanced_ocr_schema.sql');
        const migrationSQL = await promises_1.default.readFile(migrationPath, 'utf-8');
        // 執行遷移
        await client.query('BEGIN');
        await client.query(migrationSQL);
        await client.query('COMMIT');
        console.log('✅ 增強 OCR 系統資料庫遷移完成');
        // 驗證遷移結果
        const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('document_review_history', 'document_processing_stats', 'reviewer_performance_stats')
    `);
        console.log('✅ 新建立的表:', result.rows.map(row => row.table_name));
        // 檢查新增的欄位
        const columnResult = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'documents' 
      AND column_name IN ('priority', 'admin_review_required', 'review_notes', 'reviewer_id', 'reviewed_at')
    `);
        console.log('✅ documents 表新增的欄位:', columnResult.rows.map(row => row.column_name));
        // 檢查視圖
        const viewResult = await client.query(`
      SELECT table_name 
      FROM information_schema.views 
      WHERE table_schema = 'public' 
      AND table_name IN ('pending_reviews', 'review_statistics')
    `);
        console.log('✅ 新建立的視圖:', viewResult.rows.map(row => row.table_name));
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
// 如果直接執行此檔案
if (require.main === module) {
    runEnhancedOCRMigration()
        .then(() => {
        console.log('遷移完成，程序結束');
        process.exit(0);
    })
        .catch((error) => {
        console.error('遷移失敗:', error);
        process.exit(1);
    });
}
//# sourceMappingURL=run-enhanced-ocr-migration.js.map