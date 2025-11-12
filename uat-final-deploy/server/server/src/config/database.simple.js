"use strict";
// 簡化版本的 database.ts，用於開發階段
// 當正式依賴項目安裝後，可以替換回完整版本
Object.defineProperty(exports, "__esModule", { value: true });
exports.closeDatabaseConnections = exports.testDatabaseConnection = exports.getRedisClient = exports.initRedis = exports.db = void 0;
// 模擬的資料庫連接類別
class MockPool {
    constructor(config) {
        console.log('Mock Database Pool created with config:', config);
    }
    async connect() {
        console.log('Mock database connection established');
        return {
            query: async (text, params) => {
                console.log('Mock query:', text, params);
                return { rows: [], rowCount: 0 };
            },
            release: () => {
                console.log('Mock connection released');
            }
        };
    }
    async query(text, params) {
        console.log('Mock query:', text, params);
        return { rows: [], rowCount: 0 };
    }
    async end() {
        console.log('Mock database pool ended');
    }
}
// 模擬的 Redis 客戶端
class MockRedisClient {
    async connect() {
        console.log('Mock Redis connected');
    }
    async quit() {
        console.log('Mock Redis disconnected');
    }
    on(event, listener) {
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
const dbConfig = {
    connectionString: process.env.DATABASE_URL || 'postgresql://localhost:5432/domestic_helper_platform',
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
};
// 建立模擬的資料庫連接池
exports.db = new MockPool(dbConfig);
// 模擬的 Redis 客戶端
let redisClient;
const initRedis = async () => {
    if (!redisClient) {
        redisClient = new MockRedisClient();
        redisClient.on('error', (err) => {
            console.error('Mock Redis Client Error:', err);
        });
        redisClient.on('connect', () => {
            console.log('✅ Mock Redis connected successfully');
        });
        await redisClient.connect();
    }
    return redisClient;
};
exports.initRedis = initRedis;
const getRedisClient = () => {
    if (!redisClient) {
        throw new Error('Redis client not initialized. Call initRedis() first.');
    }
    return redisClient;
};
exports.getRedisClient = getRedisClient;
// 測試資料庫連接
const testDatabaseConnection = async () => {
    try {
        const client = await exports.db.connect();
        await client.query('SELECT NOW()');
        client.release();
        console.log('✅ Mock PostgreSQL connected successfully');
        return true;
    }
    catch (error) {
        console.error('❌ Mock PostgreSQL connection failed:', error);
        return false;
    }
};
exports.testDatabaseConnection = testDatabaseConnection;
// 優雅關閉連接
const closeDatabaseConnections = async () => {
    try {
        await exports.db.end();
        if (redisClient) {
            await redisClient.quit();
        }
        console.log('✅ Mock database connections closed');
    }
    catch (error) {
        console.error('❌ Error closing mock database connections:', error);
    }
};
exports.closeDatabaseConnections = closeDatabaseConnections;
//# sourceMappingURL=database.simple.js.map