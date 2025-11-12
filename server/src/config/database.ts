import { Pool, PoolConfig } from 'pg';
import { createClient, RedisClientType } from 'redis';
import dotenv from 'dotenv';

dotenv.config();

// PostgreSQL 連接配置
const dbConfig: PoolConfig = {
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
};

// 建立 PostgreSQL 連接池
export const db = new Pool(dbConfig);
export const pool = db; // 別名，用於向後兼容

// Redis 客戶端
let redisClient: RedisClientType;

export const initRedis = async (): Promise<RedisClientType> => {
  if (!redisClient) {
    redisClient = createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379',
    });

    redisClient.on('error', (err: any) => {
      console.error('Redis Client Error:', err);
    });

    redisClient.on('connect', () => {
      console.log('✅ Redis connected successfully');
    });

    await redisClient.connect();
  }
  
  return redisClient;
};

export const getRedisClient = (): RedisClientType => {
  if (!redisClient) {
    throw new Error('Redis client not initialized. Call initRedis() first.');
  }
  return redisClient;
};

// 測試資料庫連接
export const testDatabaseConnection = async (): Promise<boolean> => {
  try {
    const client = await db.connect();
    await client.query('SELECT NOW()');
    client.release();
    console.log('✅ PostgreSQL connected successfully');
    return true;
  } catch (error: any) {
    console.error('❌ PostgreSQL connection failed:', error);
    return false;
  }
};

// 優雅關閉連接
export const closeDatabaseConnections = async (): Promise<void> => {
  try {
    await db.end();
    if (redisClient) {
      await redisClient.quit();
    }
    console.log('✅ Database connections closed');
  } catch (error: any) {
    console.error('❌ Error closing database connections:', error);
  }
};