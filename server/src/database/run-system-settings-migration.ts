import { Pool } from 'pg';
import { readFileSync } from 'fs';
import { join } from 'path';
import { db } from '../config/database';

async function runSystemSettingsMigration() {
  const pool = db;
  
  try {
    console.log('🔧 Running system settings migration...');
    
    // Read the migration file
    const migrationPath = join(__dirname, 'migrations', '004_system_settings_schema.sql');
    const migrationSQL = readFileSync(migrationPath, 'utf8');
    
    // Execute the migration
    await pool.query(migrationSQL);
    
    console.log('✅ System settings migration completed successfully');
    
    // Verify tables were created
    const tablesQuery = `
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('system_settings', 'moderation_rules', 'multilingual_content', 'system_settings_log')
      ORDER BY table_name;
    `;
    
    const result = await pool.query(tablesQuery);
    console.log('📋 Created tables:', result.rows.map((row: any) => row.table_name));
    
    // Check if default data was inserted
    const settingsCount = await pool.query('SELECT COUNT(*) FROM system_settings');
    const rulesCount = await pool.query('SELECT COUNT(*) FROM moderation_rules');
    const contentCount = await pool.query('SELECT COUNT(*) FROM multilingual_content');
    
    console.log('📊 Default data inserted:');
    console.log(`   - System settings: ${settingsCount.rows[0].count}`);
    console.log(`   - Moderation rules: ${rulesCount.rows[0].count}`);
    console.log(`   - Multilingual content: ${contentCount.rows[0].count}`);
    
  } catch (error: any) {
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Run migration if this file is executed directly
if (require.main === module) {
  runSystemSettingsMigration()
    .then(() => {
      console.log('🎉 Migration completed successfully');
      process.exit(0);
    })
    .catch((error: any) => {
      console.error('💥 Migration failed:', error);
      process.exit(1);
    });
}

export { runSystemSettingsMigration };