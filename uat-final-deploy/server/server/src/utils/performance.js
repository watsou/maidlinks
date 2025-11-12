"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MemoryMonitor = exports.ResponseOptimizer = exports.ImageOptimizer = exports.PaginationOptimizer = exports.DatabaseOptimizer = void 0;
exports.optimizeQuery = optimizeQuery;
const logger_1 = require("./logger");
/**
 * 資料庫查詢優化工具
 */
class DatabaseOptimizer {
    /**
     * 記錄查詢性能
     */
    static recordQuery(queryType, duration, query) {
        const stats = this.queryStats.get(queryType) || {
            count: 0,
            totalTime: 0,
            avgTime: 0,
            slowQueries: 0
        };
        stats.count++;
        stats.totalTime += duration;
        stats.avgTime = stats.totalTime / stats.count;
        // 記錄慢查詢（超過1秒）
        if (duration > 1000) {
            stats.slowQueries++;
            logger_1.logger.warn('Slow Query Detected', {
                queryType,
                duration,
                query: query?.substring(0, 200) // 只記錄前200字符
            });
        }
        this.queryStats.set(queryType, stats);
    }
    /**
     * 獲取查詢統計
     */
    static getQueryStats() {
        const stats = {};
        for (const [queryType, data] of this.queryStats.entries()) {
            stats[queryType] = {
                ...data,
                avgTime: Math.round(data.avgTime * 100) / 100
            };
        }
        return stats;
    }
    /**
     * 查詢優化建議
     */
    static getOptimizationSuggestions() {
        const suggestions = [];
        for (const [queryType, stats] of this.queryStats.entries()) {
            if (stats.avgTime > 500) {
                suggestions.push(`${queryType} 查詢平均時間過長 (${stats.avgTime}ms)，建議添加索引`);
            }
            if (stats.slowQueries > stats.count * 0.1) {
                suggestions.push(`${queryType} 有 ${stats.slowQueries} 個慢查詢，建議優化查詢邏輯`);
            }
        }
        return suggestions;
    }
    /**
     * 重置統計
     */
    static resetStats() {
        this.queryStats.clear();
    }
}
exports.DatabaseOptimizer = DatabaseOptimizer;
DatabaseOptimizer.queryStats = new Map();
/**
 * 查詢優化裝飾器
 */
function optimizeQuery(queryType) {
    return function (target, propertyName, descriptor) {
        const method = descriptor.value;
        descriptor.value = async function (...args) {
            const start = Date.now();
            try {
                const result = await method.apply(this, args);
                const duration = Date.now() - start;
                DatabaseOptimizer.recordQuery(queryType, duration);
                return result;
            }
            catch (error) {
                const duration = Date.now() - start;
                DatabaseOptimizer.recordQuery(queryType, duration);
                throw error;
            }
        };
        return descriptor;
    };
}
/**
 * 分頁優化工具
 */
class PaginationOptimizer {
    /**
     * 優化分頁查詢
     */
    static optimizePagination(page, limit, maxLimit = 100) {
        // 限制每頁最大數量
        const optimizedLimit = Math.min(limit, maxLimit);
        // 確保頁數為正數
        const optimizedPage = Math.max(1, page);
        // 計算偏移量
        const offset = (optimizedPage - 1) * optimizedLimit;
        return {
            offset,
            limit: optimizedLimit,
            page: optimizedPage
        };
    }
    /**
     * 生成分頁快取鍵
     */
    static generateCacheKey(baseKey, page, limit, filters) {
        const filterString = filters ? JSON.stringify(filters) : '';
        return `${baseKey}:page:${page}:limit:${limit}:filters:${filterString}`;
    }
}
exports.PaginationOptimizer = PaginationOptimizer;
/**
 * 圖片優化工具
 */
class ImageOptimizer {
    /**
     * 獲取優化的圖片URL
     */
    static getOptimizedImageUrl(originalUrl, width, height, quality) {
        if (!originalUrl)
            return '';
        const url = new URL(originalUrl);
        const params = new URLSearchParams();
        if (width)
            params.set('w', width.toString());
        if (height)
            params.set('h', height.toString());
        if (quality)
            params.set('q', quality.toString());
        // 添加優化參數
        params.set('auto', 'format,compress');
        url.search = params.toString();
        return url.toString();
    }
    /**
     * 生成響應式圖片URL集合
     */
    static generateResponsiveUrls(originalUrl) {
        return {
            thumbnail: this.getOptimizedImageUrl(originalUrl, 150, 150, 80),
            small: this.getOptimizedImageUrl(originalUrl, 300, 300, 85),
            medium: this.getOptimizedImageUrl(originalUrl, 600, 600, 90),
            large: this.getOptimizedImageUrl(originalUrl, 1200, 1200, 95),
            original: originalUrl
        };
    }
}
exports.ImageOptimizer = ImageOptimizer;
/**
 * API 響應優化工具
 */
class ResponseOptimizer {
    /**
     * 壓縮響應數據
     */
    static compressResponse(data, level = 'standard') {
        if (!data || typeof data !== 'object') {
            return data;
        }
        switch (level) {
            case 'minimal':
                return this.removeNullValues(data);
            case 'standard':
                return this.removeUnnecessaryFields(this.removeNullValues(data));
            case 'full':
                return this.optimizeNestedObjects(this.removeUnnecessaryFields(this.removeNullValues(data)));
            default:
                return data;
        }
    }
    /**
     * 移除空值
     */
    static removeNullValues(obj) {
        if (Array.isArray(obj)) {
            return obj.map(item => this.removeNullValues(item));
        }
        if (typeof obj === 'object' && obj !== null) {
            const cleaned = {};
            for (const [key, value] of Object.entries(obj)) {
                if (value !== null && value !== undefined && value !== '') {
                    cleaned[key] = this.removeNullValues(value);
                }
            }
            return cleaned;
        }
        return obj;
    }
    /**
     * 移除不必要的欄位
     */
    static removeUnnecessaryFields(obj) {
        const unnecessaryFields = ['__v', 'createdAt', 'updatedAt', 'deletedAt'];
        if (Array.isArray(obj)) {
            return obj.map(item => this.removeUnnecessaryFields(item));
        }
        if (typeof obj === 'object' && obj !== null) {
            const cleaned = {};
            for (const [key, value] of Object.entries(obj)) {
                if (!unnecessaryFields.includes(key)) {
                    cleaned[key] = this.removeUnnecessaryFields(value);
                }
            }
            return cleaned;
        }
        return obj;
    }
    /**
     * 優化嵌套物件
     */
    static optimizeNestedObjects(obj) {
        if (Array.isArray(obj)) {
            return obj.map(item => this.optimizeNestedObjects(item));
        }
        if (typeof obj === 'object' && obj !== null) {
            const optimized = {};
            for (const [key, value] of Object.entries(obj)) {
                // 如果是大型陣列，只保留前幾個元素
                if (Array.isArray(value) && value.length > 10) {
                    optimized[key] = value.slice(0, 10);
                    optimized[`${key}Count`] = value.length;
                }
                else {
                    optimized[key] = this.optimizeNestedObjects(value);
                }
            }
            return optimized;
        }
        return obj;
    }
}
exports.ResponseOptimizer = ResponseOptimizer;
/**
 * 記憶體使用監控
 */
class MemoryMonitor {
    /**
     * 記錄記憶體使用情況
     */
    static recordMemoryUsage() {
        const usage = process.memoryUsage();
        this.memoryStats.push({
            timestamp: Date.now(),
            usage
        });
        // 只保留最近1小時的數據
        const oneHourAgo = Date.now() - 60 * 60 * 1000;
        this.memoryStats = this.memoryStats.filter(stat => stat.timestamp > oneHourAgo);
        // 檢查記憶體洩漏
        this.checkMemoryLeak();
    }
    /**
     * 獲取記憶體統計
     */
    static getMemoryStats() {
        const current = process.memoryUsage();
        if (this.memoryStats.length < 2) {
            return {
                current,
                trend: 'stable',
                leakDetected: false
            };
        }
        const recent = this.memoryStats.slice(-10);
        const trend = this.calculateTrend(recent);
        const leakDetected = this.detectMemoryLeak(recent);
        return {
            current,
            trend,
            leakDetected
        };
    }
    /**
     * 計算記憶體使用趨勢
     */
    static calculateTrend(stats) {
        if (stats.length < 2)
            return 'stable';
        const first = stats[0].usage.heapUsed;
        const last = stats[stats.length - 1].usage.heapUsed;
        const change = (last - first) / first;
        if (change > 0.1)
            return 'increasing';
        if (change < -0.1)
            return 'decreasing';
        return 'stable';
    }
    /**
     * 檢測記憶體洩漏
     */
    static detectMemoryLeak(stats) {
        if (stats.length < 5)
            return false;
        // 檢查是否持續增長
        let increasingCount = 0;
        for (let i = 1; i < stats.length; i++) {
            if (stats[i].usage.heapUsed > stats[i - 1].usage.heapUsed) {
                increasingCount++;
            }
        }
        return increasingCount >= stats.length * 0.8; // 80%的時間都在增長
    }
    /**
     * 檢查記憶體洩漏
     */
    static checkMemoryLeak() {
        const stats = this.getMemoryStats();
        if (stats.leakDetected) {
            logger_1.logger.warn('Potential Memory Leak Detected', {
                currentUsage: stats.current,
                trend: stats.trend
            });
        }
        // 如果記憶體使用超過閾值，觸發垃圾回收
        const heapUsedMB = stats.current.heapUsed / 1024 / 1024;
        if (heapUsedMB > 500) { // 500MB 閾值
            logger_1.logger.warn('High Memory Usage Detected', {
                heapUsedMB: Math.round(heapUsedMB),
                threshold: 500
            });
            // 強制垃圾回收（如果可用）
            if (global.gc) {
                global.gc();
                logger_1.logger.info('Garbage collection triggered');
            }
        }
    }
}
exports.MemoryMonitor = MemoryMonitor;
MemoryMonitor.memoryStats = [];
// 定期監控記憶體使用
setInterval(() => {
    MemoryMonitor.recordMemoryUsage();
}, 30000); // 每30秒記錄一次
exports.default = {
    DatabaseOptimizer,
    optimizeQuery,
    PaginationOptimizer,
    ImageOptimizer,
    ResponseOptimizer,
    MemoryMonitor
};
//# sourceMappingURL=performance.js.map