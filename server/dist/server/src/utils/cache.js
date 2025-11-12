"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.redisCache = exports.queryCache = exports.memoryCache = exports.RedisCache = exports.QueryCache = exports.MemoryCache = void 0;
exports.cached = cached;
const logger_1 = require("./logger");
/**
 * 記憶體快取管理器
 */
class MemoryCache {
    constructor(maxSize = 1000, defaultTTL = 300000) {
        this.cache = new Map();
        this.stats = {
            hits: 0,
            misses: 0,
            sets: 0,
            deletes: 0
        };
        this.maxSize = maxSize;
        this.defaultTTL = defaultTTL;
        // 定期清理過期項目
        setInterval(() => this.cleanup(), 60000); // 每分鐘清理一次
    }
    /**
     * 設置快取項目
     */
    set(key, value, ttl) {
        const expiry = Date.now() + (ttl || this.defaultTTL);
        // 如果快取已滿，移除最舊的項目
        if (this.cache.size >= this.maxSize && !this.cache.has(key)) {
            this.evictOldest();
        }
        this.cache.set(key, {
            value,
            expiry,
            hits: 0,
            created: Date.now()
        });
        this.stats.sets++;
        logger_1.logger.debug('Cache set', { key, ttl: ttl || this.defaultTTL });
    }
    /**
     * 獲取快取項目
     */
    get(key) {
        const item = this.cache.get(key);
        if (!item) {
            this.stats.misses++;
            logger_1.logger.debug('Cache miss', { key });
            return null;
        }
        if (Date.now() > item.expiry) {
            this.cache.delete(key);
            this.stats.misses++;
            logger_1.logger.debug('Cache expired', { key });
            return null;
        }
        item.hits++;
        this.stats.hits++;
        logger_1.logger.debug('Cache hit', { key, hits: item.hits });
        return item.value;
    }
    /**
     * 刪除快取項目
     */
    delete(key) {
        const deleted = this.cache.delete(key);
        if (deleted) {
            this.stats.deletes++;
            logger_1.logger.debug('Cache delete', { key });
        }
        return deleted;
    }
    /**
     * 檢查快取是否存在
     */
    has(key) {
        const item = this.cache.get(key);
        if (!item)
            return false;
        if (Date.now() > item.expiry) {
            this.cache.delete(key);
            return false;
        }
        return true;
    }
    /**
     * 清空所有快取
     */
    clear() {
        this.cache.clear();
        this.stats = { hits: 0, misses: 0, sets: 0, deletes: 0 };
        logger_1.logger.info('Cache cleared');
    }
    /**
     * 獲取快取統計
     */
    getStats() {
        const totalRequests = this.stats.hits + this.stats.misses;
        const hitRate = totalRequests > 0 ? (this.stats.hits / totalRequests) * 100 : 0;
        return {
            ...this.stats,
            size: this.cache.size,
            hitRate: Math.round(hitRate * 100) / 100
        };
    }
    /**
     * 清理過期項目
     */
    cleanup() {
        const now = Date.now();
        let cleanedCount = 0;
        for (const [key, item] of this.cache.entries()) {
            if (now > item.expiry) {
                this.cache.delete(key);
                cleanedCount++;
            }
        }
        if (cleanedCount > 0) {
            logger_1.logger.debug('Cache cleanup completed', { cleanedCount });
        }
    }
    /**
     * 移除最舊的項目
     */
    evictOldest() {
        let oldestKey = null;
        let oldestTime = Date.now();
        for (const [key, item] of this.cache.entries()) {
            if (item.created < oldestTime) {
                oldestTime = item.created;
                oldestKey = key;
            }
        }
        if (oldestKey) {
            this.cache.delete(oldestKey);
            logger_1.logger.debug('Cache eviction', { evictedKey: oldestKey });
        }
    }
    /**
     * 獲取快取大小
     */
    size() {
        return this.cache.size;
    }
    /**
     * 獲取所有快取鍵
     */
    keys() {
        return Array.from(this.cache.keys());
    }
}
exports.MemoryCache = MemoryCache;
/**
 * 快取裝飾器
 */
function cached(ttl, keyGenerator) {
    return function (target, propertyName, descriptor) {
        const method = descriptor.value;
        const cache = new MemoryCache();
        descriptor.value = async function (...args) {
            const cacheKey = keyGenerator ?
                keyGenerator(...args) :
                `${target.constructor.name}.${propertyName}:${JSON.stringify(args)}`;
            // 嘗試從快取獲取
            const cachedResult = cache.get(cacheKey);
            if (cachedResult !== null) {
                return cachedResult;
            }
            // 執行原方法
            const result = await method.apply(this, args);
            // 儲存到快取
            cache.set(cacheKey, result, ttl);
            return result;
        };
        // 添加清除快取的方法
        descriptor.value.clearCache = () => cache.clear();
        descriptor.value.getCacheStats = () => cache.getStats();
        return descriptor;
    };
}
/**
 * 查詢結果快取管理器
 */
class QueryCache {
    constructor() {
        this.cache = new MemoryCache(500, 600000); // 10分鐘TTL，最多500個項目
    }
    /**
     * 快取搜尋結果
     */
    cacheSearchResults(query, results, ttl) {
        const key = this.generateSearchKey(query);
        this.cache.set(key, results, ttl);
    }
    /**
     * 獲取快取的搜尋結果
     */
    getCachedSearchResults(query) {
        const key = this.generateSearchKey(query);
        return this.cache.get(key);
    }
    /**
     * 快取用戶檔案
     */
    cacheUserProfile(userId, profile, ttl) {
        const key = `profile:${userId}`;
        this.cache.set(key, profile, ttl);
    }
    /**
     * 獲取快取的用戶檔案
     */
    getCachedUserProfile(userId) {
        const key = `profile:${userId}`;
        return this.cache.get(key);
    }
    /**
     * 清除用戶相關快取
     */
    clearUserCache(userId) {
        const keys = this.cache.keys();
        const userKeys = keys.filter(key => key.includes(userId));
        userKeys.forEach(key => this.cache.delete(key));
    }
    /**
     * 生成搜尋快取鍵
     */
    generateSearchKey(query) {
        const sortedQuery = Object.keys(query)
            .sort()
            .reduce((result, key) => {
            result[key] = query[key];
            return result;
        }, {});
        return `search:${JSON.stringify(sortedQuery)}`;
    }
    /**
     * 獲取快取統計
     */
    getStats() {
        return this.cache.getStats();
    }
}
exports.QueryCache = QueryCache;
/**
 * Redis 快取管理器（如果有 Redis）
 */
class RedisCache {
    constructor() {
        this.isConnected = false;
        this.initializeRedis();
    }
    async initializeRedis() {
        try {
            // 這裡可以初始化 Redis 客戶端
            // const redis = require('redis');
            // this.client = redis.createClient(process.env.REDIS_URL);
            // await this.client.connect();
            // this.isConnected = true;
            logger_1.logger.info('Redis cache initialized (mock)');
        }
        catch (error) {
            logger_1.logger.warn('Redis not available, using memory cache', error);
            this.isConnected = false;
        }
    }
    async set(key, value, ttl) {
        if (!this.isConnected)
            return;
        try {
            const serialized = JSON.stringify(value);
            if (ttl) {
                await this.client.setEx(key, ttl, serialized);
            }
            else {
                await this.client.set(key, serialized);
            }
        }
        catch (error) {
            logger_1.logger.error('Redis set error', error);
        }
    }
    async get(key) {
        if (!this.isConnected)
            return null;
        try {
            const value = await this.client.get(key);
            return value ? JSON.parse(value) : null;
        }
        catch (error) {
            logger_1.logger.error('Redis get error', error);
            return null;
        }
    }
    async delete(key) {
        if (!this.isConnected)
            return false;
        try {
            const result = await this.client.del(key);
            return result > 0;
        }
        catch (error) {
            logger_1.logger.error('Redis delete error', error);
            return false;
        }
    }
    async clear() {
        if (!this.isConnected)
            return;
        try {
            await this.client.flushDb();
        }
        catch (error) {
            logger_1.logger.error('Redis clear error', error);
        }
    }
}
exports.RedisCache = RedisCache;
// 導出單例實例
exports.memoryCache = new MemoryCache();
exports.queryCache = new QueryCache();
exports.redisCache = new RedisCache();
exports.default = {
    MemoryCache,
    QueryCache,
    RedisCache,
    cached,
    memoryCache: exports.memoryCache,
    queryCache: exports.queryCache,
    redisCache: exports.redisCache
};
//# sourceMappingURL=cache.js.map