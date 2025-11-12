"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.closeDatabaseConnections = exports.testDatabaseConnection = exports.getRedisClient = exports.initRedis = exports.pool = exports.db = void 0;
const pg_1 = require("pg");
const redis_1 = require("redis");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
// PostgreSQL 連接配置
const dbConfig = {
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
};
// 建立 PostgreSQL 連接池
exports.db = new pg_1.Pool(dbConfig);
exports.pool = exports.db; // 別名，用於向後兼容
// Redis 客戶端
let redisClient;
const initRedis = async () => {
    if (!redisClient) {
        redisClient = (0, redis_1.createClient)({
            url: process.env.REDIS_URL || 'redis://localhost:6379',
        });
        redisClient.on('error', (err) => {
            console.error('Redis Client Error:', err);
        });
        redisClient.on('connect', () => {
            console.log('✅ Redis connected successfully');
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
        console.log('✅ PostgreSQL connected successfully');
        return true;
    }
    catch (error) {
        console.error('❌ PostgreSQL connection failed:', error);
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
        console.log('✅ Database connections closed');
    }
    catch (error) {
        console.error('❌ Error closing database connections:', error);
    }
};
exports.closeDatabaseConnections = closeDatabaseConnections;
//# sourceMappingURL=database.js.map