/**
 * 執行內容審核系統資料庫遷移
 */

import { db } from '../config/database';
import * as fs from 'fs';
import * as path from 'path';

async function runMigration() {
  try {
    console.log('開始執行內容審核系統資料庫遷移...\n');

    // 讀取遷移 SQL 檔案
    const migrationPath = path.join(__dirname, 'migrations', '008_content_moderation_schema.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf-8');

    // 執行遷移
    console.log('執行 SQL 遷移...');
    await db.query(migrationSQL);
    console.log('✓ SQL 遷移執行成功\n');

    // 驗證資料表是否創建成功
    console.log('驗證資料表...');
    
    const tables = ['message_reports', 'moderation_rules', 'moderation_logs'];
    
    for (const table of tables) {
      const result = await db.query(`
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
    const rulesResult = await db.query(`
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
  } catch (error: any) {
    console.error('✗ 遷移失敗:', error);
    process.exit(1);
  }
}

// 執行遷移
runMigration();
