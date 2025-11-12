import fs from 'fs';
import path from 'path';
import { db } from '../config/database';

interface Migration {
  id: string;
  filename: string;
  sql: string;
}

// 建立遷移記錄表
const createMigrationsTable = async (): Promise<void> => {
  const query = `
    CREATE TABLE IF NOT EXISTS migrations (
      id VARCHAR(255) PRIMARY KEY,
      filename VARCHAR(255) NOT NULL,
      executed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `;
  
  await db.query(query);
};

// 獲取已執行的遷移
const getExecutedMigrations = async (): Promise<string[]> => {
  const result = await db.query('SELECT id FROM migrations ORDER BY executed_at');
  return result.rows.map(row => row.id);
};

// 讀取遷移檔案
const readMigrationFiles = (): Migration[] => {
  const migrationsDir = path.join(__dirname, 'migrations');
  const files = fs.readdirSync(migrationsDir)
    .filter(file => file.endsWith('.sql'))
    .sort();

  return files.map(filename => {
    const id = filename.replace('.sql', '');
    const sql = fs.readFileSync(path.join(migrationsDir, filename), 'utf8');
    
    return { id, filename, sql };
  });
};

// 執行單個遷移
const executeMigration = async (migration: Migration): Promise<void> => {
  const client = await db.connect();
  
  try {
    await client.query('BEGIN');
    
    // 執行遷移 SQL
    await client.query(migration.sql);
    
    // 記錄遷移
    await client.query(
      'INSERT INTO migrations (id, filename) VALUES ($1, $2)',
      [migration.id, migration.filename]
    );
    
    await client.query('COMMIT');
    console.log(`✅ Migration ${migration.filename} executed successfully`);
  } catch (error: any) {
    await client.query('ROLLBACK');
    console.error(`❌ Migration ${migration.filename} failed:`, error);
    throw error;
  } finally {
    client.release();
  }
};

// 執行所有待執行的遷移
export const runMigrations = async (): Promise<void> => {
  try {
    console.log('🔄 Starting database migrations...');
    
    // 建立遷移記錄表
    await createMigrationsTable();
    
    // 獲取已執行的遷移
    const executedMigrations = await getExecutedMigrations();
    
    // 讀取所有遷移檔案
    const allMigrations = readMigrationFiles();
    
    // 篩選出待執行的遷移
    const pendingMigrations = allMigrations.filter(
      migration => !executedMigrations.includes(migration.id)
    );
    
    if (pendingMigrations.length === 0) {
      console.log('✅ No pending migrations');
      return;
    }
    
    console.log(`📋 Found ${pendingMigrations.length} pending migrations`);
    
    // 執行待執行的遷移
    for (const migration of pendingMigrations) {
      await executeMigration(migration);
    }
    
    console.log('✅ All migrations completed successfully');
  } catch (error: any) {
    console.error('❌ Migration failed:', error);
    throw error;
  }
};

// 回滾最後一個遷移 (開發用)
export const rollbackLastMigration = async (): Promise<void> => {
  try {
    const result = await db.query(
      'SELECT id, filename FROM migrations ORDER BY executed_at DESC LIMIT 1'
    );
    
    if (result.rows.length === 0) {
      console.log('No migrations to rollback');
      return;
    }
    
    const lastMigration = result.rows[0];
    
    // 刪除遷移記錄
    await db.query('DELETE FROM migrations WHERE id = $1', [lastMigration.id]);
    
    console.log(`✅ Rolled back migration: ${lastMigration.filename}`);
    console.log('⚠️  Note: You may need to manually revert database changes');
  } catch (error: any) {
    console.error('❌ Rollback failed:', error);
    throw error;
  }
};

// 如果直接執行此檔案，則運行遷移
if (require.main === module) {
  runMigrations()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}