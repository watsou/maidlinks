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
export declare class MemoryCache {
    private cache;
    private stats;
    private maxSize;
    private defaultTTL;
    constructor(maxSize?: number, defaultTTL?: number);
    /**
     * 設置快取項目
     */
    set<T>(key: string, value: T, ttl?: number): void;
    /**
     * 獲取快取項目
     */
    get<T>(key: string): T | null;
    /**
     * 刪除快取項目
     */
    delete(key: string): boolean;
    /**
     * 檢查快取是否存在
     */
    has(key: string): boolean;
    /**
     * 清空所有快取
     */
    clear(): void;
    /**
     * 獲取快取統計
     */
    getStats(): CacheStats;
    /**
     * 清理過期項目
     */
    private cleanup;
    /**
     * 移除最舊的項目
     */
    private evictOldest;
    /**
     * 獲取快取大小
     */
    size(): number;
    /**
     * 獲取所有快取鍵
     */
    keys(): string[];
}
/**
 * 快取裝飾器
 */
export declare function cached(ttl?: number, keyGenerator?: (...args: any[]) => string): (target: any, propertyName: string, descriptor: PropertyDescriptor) => PropertyDescriptor;
/**
 * 查詢結果快取管理器
 */
export declare class QueryCache {
    private cache;
    constructor();
    /**
     * 快取搜尋結果
     */
    cacheSearchResults(query: any, results: any[], ttl?: number): void;
    /**
     * 獲取快取的搜尋結果
     */
    getCachedSearchResults(query: any): any[] | null;
    /**
     * 快取用戶檔案
     */
    cacheUserProfile(userId: string, profile: any, ttl?: number): void;
    /**
     * 獲取快取的用戶檔案
     */
    getCachedUserProfile(userId: string): any | null;
    /**
     * 清除用戶相關快取
     */
    clearUserCache(userId: string): void;
    /**
     * 生成搜尋快取鍵
     */
    private generateSearchKey;
    /**
     * 獲取快取統計
     */
    getStats(): CacheStats;
}
/**
 * Redis 快取管理器（如果有 Redis）
 */
export declare class RedisCache {
    private client;
    private isConnected;
    constructor();
    private initializeRedis;
    set(key: string, value: any, ttl?: number): Promise<void>;
    get(key: string): Promise<any | null>;
    delete(key: string): Promise<boolean>;
    clear(): Promise<void>;
}
export declare const memoryCache: MemoryCache;
export declare const queryCache: QueryCache;
export declare const redisCache: RedisCache;
declare const _default: {
    MemoryCache: typeof MemoryCache;
    QueryCache: typeof QueryCache;
    RedisCache: typeof RedisCache;
    cached: typeof cached;
    memoryCache: MemoryCache;
    queryCache: QueryCache;
    redisCache: RedisCache;
};
export default _default;
//# sourceMappingURL=cache.d.ts.map