"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.rollbackLastMigration = exports.runMigrations = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const database_1 = require("../config/database");
// 建立遷移記錄表
const createMigrationsTable = async () => {
    const query = `
    CREATE TABLE IF NOT EXISTS migrations (
      id VARCHAR(255) PRIMARY KEY,
      filename VARCHAR(255) NOT NULL,
      executed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `;
    await database_1.db.query(query);
};
// 獲取已執行的遷移
const getExecutedMigrations = async () => {
    const result = await database_1.db.query('SELECT id FROM migrations ORDER BY executed_at');
    return result.rows.map(row => row.id);
};
// 讀取遷移檔案
const readMigrationFiles = () => {
    const migrationsDir = path_1.default.join(__dirname, 'migrations');
    const files = fs_1.default.readdirSync(migrationsDir)
        .filter(file => file.endsWith('.sql'))
        .sort();
    return files.map(filename => {
        const id = filename.replace('.sql', '');
        const sql = fs_1.default.readFileSync(path_1.default.join(migrationsDir, filename), 'utf8');
        return { id, filename, sql };
    });
};
// 執行單個遷移
const executeMigration = async (migration) => {
    const client = await database_1.db.connect();
    try {
        await client.query('BEGIN');
        // 執行遷移 SQL
        await client.query(migration.sql);
        // 記錄遷移
        await client.query('INSERT INTO migrations (id, filename) VALUES ($1, $2)', [migration.id, migration.filename]);
        await client.query('COMMIT');
        console.log(`✅ Migration ${migration.filename} executed successfully`);
    }
    catch (error) {
        await client.query('ROLLBACK');
        console.error(`❌ Migration ${migration.filename} failed:`, error);
        throw error;
    }
    finally {
        client.release();
    }
};
// 執行所有待執行的遷移
const runMigrations = async () => {
    try {
        console.log('🔄 Starting database migrations...');
        // 建立遷移記錄表
        await createMigrationsTable();
        // 獲取已執行的遷移
        const executedMigrations = await getExecutedMigrations();
        // 讀取所有遷移檔案
        const allMigrations = readMigrationFiles();
        // 篩選出待執行的遷移
        const pendingMigrations = allMigrations.filter(migration => !executedMigrations.includes(migration.id));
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
    }
    catch (error) {
        console.error('❌ Migration failed:', error);
        throw error;
    }
};
exports.runMigrations = runMigrations;
// 回滾最後一個遷移 (開發用)
const rollbackLastMigration = async () => {
    try {
        const result = await database_1.db.query('SELECT id, filename FROM migrations ORDER BY executed_at DESC LIMIT 1');
        if (result.rows.length === 0) {
            console.log('No migrations to rollback');
            return;
        }
        const lastMigration = result.rows[0];
        // 刪除遷移記錄
        await database_1.db.query('DELETE FROM migrations WHERE id = $1', [lastMigration.id]);
        console.log(`✅ Rolled back migration: ${lastMigration.filename}`);
        console.log('⚠️  Note: You may need to manually revert database changes');
    }
    catch (error) {
        console.error('❌ Rollback failed:', error);
        throw error;
    }
};
exports.rollbackLastMigration = rollbackLastMigration;
// 如果直接執行此檔案，則運行遷移
if (require.main === module) {
    (0, exports.runMigrations)()
        .then(() => process.exit(0))
        .catch(() => process.exit(1));
}
//# sourceMappingURL=migrate.js.map