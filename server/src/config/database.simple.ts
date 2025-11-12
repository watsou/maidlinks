// 簡化版本的 database.ts，用於開發階段
// 當正式依賴項目安裝後，可以替換回完整版本

// 基本類型定義
interface PoolConfig {
  connectionString?: string;
  ssl?: any;
  max?: number;
  idleTimeoutMillis?: number;
  connectionTimeoutMillis?: number;
}

interface QueryResult {
  rows: any[];
  rowCount: number;
}

// 模擬的資料庫連接類別
class MockPool {
  constructor(config?: PoolConfig) {
    console.log('Mock Database Pool created with config:', config);
  }

  async connect(): Promise<any> {
    console.log('Mock database connection established');
    return {
      query: async (text: string, params?: any[]) => {
        console.log('Mock query:', text, params);
        return { rows: [], rowCount: 0 };
      },
      release: () => {
        console.log('Mock connection released');
      }
    };
  }

  async query(text: string, params?: any[]): Promise<QueryResult> {
    console.log('Mock query:', text, params);
    return { rows: [], rowCount: 0 };
  }

  async end(): Promise<void> {
    console.log('Mock database pool ended');
  }
}

// 模擬的 Redis 客戶端
class MockRedisClient {
  async connect(): Promise<void> {
    console.log('Mock Redis connected');
  }

  async quit(): Promise<void> {
    console.log('Mock Redis disconnected');
  }

  on(event: string, listener: (...args: any[]) => void): void {
    console.log(`Mock Redis event listener added for: ${event}`);
    if (event === 'connect') {
      setTimeout(() => listener(), 100);
    }
  }
}

// 載入環境變數（模擬）
const loadEnv = () => {
  console.log('Loading environment variables...');
  // 在實際應用中，這裡會載入 .env 檔案
};

loadEnv();

// 資料庫配置
const dbConfig: PoolConfig = {
  connectionString: process.env.DATABASE_URL || 'postgresql://localhost:5432/domestic_helper_platform',
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
};

// 建立模擬的資料庫連接池
export const db = new MockPool(dbConfig);

// 模擬的 Redis 客戶端
let redisClient: MockRedisClient;

export const initRedis = async (): Promise<MockRedisClient> => {
  if (!redisClient) {
    redisClient = new MockRedisClient();

    redisClient.on('error', (err: any) => {
      console.error('Mock Redis Client Error:', err);
    });

    redisClient.on('connect', () => {
      console.log('✅ Mock Redis connected successfully');
    });

    await redisClient.connect();
  }
  
  return redisClient;
};

export const getRedisClient = (): MockRedisClient => {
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
    console.log('✅ Mock PostgreSQL connected successfully');
    return true;
  } catch (error: any) {
    console.error('❌ Mock PostgreSQL connection failed:', error);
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
    console.log('✅ Mock database connections closed');
  } catch (error: any) {
    console.error('❌ Error closing mock database connections:', error);
  }
};