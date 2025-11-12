/**
 * 資料庫查詢優化工具
 */
export declare class DatabaseOptimizer {
    private static queryStats;
    /**
     * 記錄查詢性能
     */
    static recordQuery(queryType: string, duration: number, query?: string): void;
    /**
     * 獲取查詢統計
     */
    static getQueryStats(): Record<string, any>;
    /**
     * 查詢優化建議
     */
    static getOptimizationSuggestions(): string[];
    /**
     * 重置統計
     */
    static resetStats(): void;
}
/**
 * 查詢優化裝飾器
 */
export declare function optimizeQuery(queryType: string): (target: any, propertyName: string, descriptor: PropertyDescriptor) => PropertyDescriptor;
/**
 * 分頁優化工具
 */
export declare class PaginationOptimizer {
    /**
     * 優化分頁查詢
     */
    static optimizePagination(page: number, limit: number, maxLimit?: number): {
        offset: number;
        limit: number;
        page: number;
    };
    /**
     * 生成分頁快取鍵
     */
    static generateCacheKey(baseKey: string, page: number, limit: number, filters?: any): string;
}
/**
 * 圖片優化工具
 */
export declare class ImageOptimizer {
    /**
     * 獲取優化的圖片URL
     */
    static getOptimizedImageUrl(originalUrl: string, width?: number, height?: number, quality?: number): string;
    /**
     * 生成響應式圖片URL集合
     */
    static generateResponsiveUrls(originalUrl: string): {
        thumbnail: string;
        small: string;
        medium: string;
        large: string;
        original: string;
    };
}
/**
 * API 響應優化工具
 */
export declare class ResponseOptimizer {
    /**
     * 壓縮響應數據
     */
    static compressResponse(data: any, level?: 'minimal' | 'standard' | 'full'): any;
    /**
     * 移除空值
     */
    private static removeNullValues;
    /**
     * 移除不必要的欄位
     */
    private static removeUnnecessaryFields;
    /**
     * 優化嵌套物件
     */
    private static optimizeNestedObjects;
}
/**
 * 記憶體使用監控
 */
export declare class MemoryMonitor {
    private static memoryStats;
    /**
     * 記錄記憶體使用情況
     */
    static recordMemoryUsage(): void;
    /**
     * 獲取記憶體統計
     */
    static getMemoryStats(): {
        current: NodeJS.MemoryUsage;
        trend: 'increasing' | 'stable' | 'decreasing';
        leakDetected: boolean;
    };
    /**
     * 計算記憶體使用趨勢
     */
    private static calculateTrend;
    /**
     * 檢測記憶體洩漏
     */
    private static detectMemoryLeak;
    /**
     * 檢查記憶體洩漏
     */
    private static checkMemoryLeak;
}
declare const _default: {
    DatabaseOptimizer: typeof DatabaseOptimizer;
    optimizeQuery: typeof optimizeQuery;
    PaginationOptimizer: typeof PaginationOptimizer;
    ImageOptimizer: typeof ImageOptimizer;
    ResponseOptimizer: typeof ResponseOptimizer;
    MemoryMonitor: typeof MemoryMonitor;
};
export default _default;
//# sourceMappingURL=performance.d.ts.map