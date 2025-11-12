import { db } from '../config/database';
import * as fs from 'fs';
import * as path from 'path';

async function runMessageLimitsMigration() {
  try {
    console.log('開始執行訊息限制系統遷移...');

    // 讀取 SQL 檔案
    const sqlPath = path.join(__dirname, 'migrations', '009_message_limits_schema.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    // 執行 SQL
    await db.query(sql);

    console.log('✅ 訊息限制系統遷移完成！');
    console.log('已創建：');
    console.log('  - conversations 表（對話追蹤）');
    console.log('  - 訊息表新欄位（is_content_masked, masked_content, contains_numbers, conversation_id）');
    console.log('  - 相關索引和觸發器');
    console.log('  - 輔助函數（get_or_create_conversation, can_employer_send_message）');

    process.exit(0);
  } catch (error: any) {
    console.error('❌ 遷移失敗:', error);
    process.exit(1);
  }
}

runMessageLimitsMigration();
