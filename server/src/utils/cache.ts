import { logger } from './logger';

// 記憶體快取介面
interface CacheItem<T> {
  value: T;
  expiry: number;
  hits: number;
  created: number;
}

// 快取統計
interface CacheStats {
  hits: number;
  misses: number;
  sets: number;
  deletes: number;
  size: number;
  hitRate: number;
}

/**
 * 記憶體快取管理器
 */
export class MemoryCache {
  private cache = new Map<string, CacheItem<any>>();
  private stats = {
    hits: 0,
    misses: 0,
    sets: 0,
    deletes: 0
  };
  private maxSize: number;
  private defaultTTL: number;

  constructor(maxSize: number = 1000, defaultTTL: number = 300000) { // 5分鐘預設TTL
    this.maxSize = maxSize;
    this.defaultTTL = defaultTTL;
    
    // 定期清理過期項目
    setInterval(() => this.cleanup(), 60000); // 每分鐘清理一次
  }

  /**
   * 設置快取項目
   */
  set<T>(key: string, value: T, ttl?: number): void {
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
    
    logger.debug('Cache set', { key, ttl: ttl || this.defaultTTL });
  }

  /**
   * 獲取快取項目
   */
  get<T>(key: string): T | null {
    const item = this.cache.get(key);
    
    if (!item) {
      this.stats.misses++;
      logger.debug('Cache miss', { key });
      return null;
    }

    if (Date.now() > item.expiry) {
      this.cache.delete(key);
      this.stats.misses++;
      logger.debug('Cache expired', { key });
      return null;
    }

    item.hits++;
    this.stats.hits++;
    logger.debug('Cache hit', { key, hits: item.hits });
    
    return item.value;
  }

  /**
   * 刪除快取項目
   */
  delete(key: string): boolean {
    const deleted = this.cache.delete(key);
    if (deleted) {
      this.stats.deletes++;
      logger.debug('Cache delete', { key });
    }
    return deleted;
  }

  /**
   * 檢查快取是否存在
   */
  has(key: string): boolean {
    const item = this.cache.get(key);
    if (!item) return false;
    
    if (Date.now() > item.expiry) {
      this.cache.delete(key);
      return false;
    }
    
    return true;
  }

  /**
   * 清空所有快取
   */
  clear(): void {
    this.cache.clear();
    this.stats = { hits: 0, misses: 0, sets: 0, deletes: 0 };
    logger.info('Cache cleared');
  }

  /**
   * 獲取快取統計
   */
  getStats(): CacheStats {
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
  private cleanup(): void {
    const now = Date.now();
    let cleanedCount = 0;

    for (const [key, item] of this.cache.entries()) {
      if (now > item.expiry) {
        this.cache.delete(key);
        cleanedCount++;
      }
    }

    if (cleanedCount > 0) {
      logger.debug('Cache cleanup completed', { cleanedCount });
    }
  }

  /**
   * 移除最舊的項目
   */
  private evictOldest(): void {
    let oldestKey: string | null = null;
    let oldestTime = Date.now();

    for (const [key, item] of this.cache.entries()) {
      if (item.created < oldestTime) {
        oldestTime = item.created;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.cache.delete(oldestKey);
      logger.debug('Cache eviction', { evictedKey: oldestKey });
    }
  }

  /**
   * 獲取快取大小
   */
  size(): number {
    return this.cache.size;
  }

  /**
   * 獲取所有快取鍵
   */
  keys(): string[] {
    return Array.from(this.cache.keys());
  }
}

/**
 * 快取裝飾器
 */
export function cached(ttl?: number, keyGenerator?: (...args: any[]) => string) {
  return function (target: any, propertyName: string, descriptor: PropertyDescriptor) {
    const method = descriptor.value;
    const cache = new MemoryCache();

    descriptor.value = async function (...args: any[]) {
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
    (descriptor.value as any).clearCache = () => cache.clear();
    (descriptor.value as any).getCacheStats = () => cache.getStats();

    return descriptor;
  };
}

/**
 * 查詢結果快取管理器
 */
export class QueryCache {
  private cache: MemoryCache;

  constructor() {
    this.cache = new MemoryCache(500, 600000); // 10分鐘TTL，最多500個項目
  }

  /**
   * 快取搜尋結果
   */
  cacheSearchResults(query: any, results: any[], ttl?: number): void {
    const key = this.generateSearchKey(query);
    this.cache.set(key, results, ttl);
  }

  /**
   * 獲取快取的搜尋結果
   */
  getCachedSearchResults(query: any): any[] | null {
    const key = this.generateSearchKey(query);
    return this.cache.get(key);
  }

  /**
   * 快取用戶檔案
   */
  cacheUserProfile(userId: string, profile: any, ttl?: number): void {
    const key = `profile:${userId}`;
    this.cache.set(key, profile, ttl);
  }

  /**
   * 獲取快取的用戶檔案
   */
  getCachedUserProfile(userId: string): any | null {
    const key = `profile:${userId}`;
    return this.cache.get(key);
  }

  /**
   * 清除用戶相關快取
   */
  clearUserCache(userId: string): void {
    const keys = this.cache.keys();
    const userKeys = keys.filter(key => key.includes(userId));
    
    userKeys.forEach(key => this.cache.delete(key));
  }

  /**
   * 生成搜尋快取鍵
   */
  private generateSearchKey(query: any): string {
    const sortedQuery = Object.keys(query)
      .sort()
      .reduce((result: any, key) => {
        result[key] = query[key];
        return result;
      }, {});
    
    return `search:${JSON.stringify(sortedQuery)}`;
  }

  /**
   * 獲取快取統計
   */
  getStats(): CacheStats {
    return this.cache.getStats();
  }
}

/**
 * Redis 快取管理器（如果有 Redis）
 */
export class RedisCache {
  private client: any;
  private isConnected: boolean = false;

  constructor() {
    this.initializeRedis();
  }

  private async initializeRedis(): Promise<void> {
    try {
      // 這裡可以初始化 Redis 客戶端
      // const redis = require('redis');
      // this.client = redis.createClient(process.env.REDIS_URL);
      // await this.client.connect();
      // this.isConnected = true;
      
      logger.info('Redis cache initialized (mock)');
    } catch (error: any) {
      logger.warn('Redis not available, using memory cache', error);
      this.isConnected = false;
    }
  }

  async set(key: string, value: any, ttl?: number): Promise<void> {
    if (!this.isConnected) return;

    try {
      const serialized = JSON.stringify(value);
      if (ttl) {
        await this.client.setEx(key, ttl, serialized);
      } else {
        await this.client.set(key, serialized);
      }
    } catch (error: any) {
      logger.error('Redis set error', error);
    }
  }

  async get(key: string): Promise<any | null> {
    if (!this.isConnected) return null;

    try {
      const value = await this.client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error: any) {
      logger.error('Redis get error', error);
      return null;
    }
  }

  async delete(key: string): Promise<boolean> {
    if (!this.isConnected) return false;

    try {
      const result = await this.client.del(key);
      return result > 0;
    } catch (error: any) {
      logger.error('Redis delete error', error);
      return false;
    }
  }

  async clear(): Promise<void> {
    if (!this.isConnected) return;

    try {
      await this.client.flushDb();
    } catch (error: any) {
      logger.error('Redis clear error', error);
    }
  }
}

// 導出單例實例
export const memoryCache = new MemoryCache();
export const queryCache = new QueryCache();
export const redisCache = new RedisCache();

export default {
  MemoryCache,
  QueryCache,
  RedisCache,
  cached,
  memoryCache,
  queryCache,
  redisCache
};