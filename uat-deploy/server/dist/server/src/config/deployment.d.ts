/**
 * 部署前檢查清單
 */
export declare class DeploymentChecker {
    /**
     * 執行完整的部署前檢查
     */
    static runPreDeploymentChecks(): Promise<{
        passed: boolean;
        checks: Array<{
            name: string;
            passed: boolean;
            message: string;
        }>;
    }>;
    /**
     * 檢查環境變數
     */
    private static checkEnvironmentVariables;
    /**
     * 檢查資料庫連接
     */
    private static checkDatabaseConnection;
    /**
     * 檢查 Redis 連接
     */
    private static checkRedisConnection;
    /**
     * 檢查外部服務
     */
    private static checkExternalServices;
    /**
     * 檢查檔案權限
     */
    private static checkFilePermissions;
    /**
     * 檢查安全配置
     */
    private static checkSecurityConfiguration;
    /**
     * 檢查性能設定
     */
    private static checkPerformanceSettings;
}
/**
 * 健康檢查端點處理器
 */
export declare class HealthChecker {
    /**
     * 基本健康檢查
     */
    static basicHealthCheck(): Promise<{
        status: 'healthy' | 'unhealthy';
        timestamp: string;
        uptime: number;
        version: string;
    }>;
    /**
     * 詳細健康檢查
     */
    static detailedHealthCheck(): Promise<{
        status: 'healthy' | 'degraded' | 'unhealthy';
        checks: Record<string, {
            status: string;
            message?: string;
            duration?: number;
        }>;
        timestamp: string;
    }>;
    /**
     * 檢查外部服務健康狀態
     */
    private static checkExternalServicesHealth;
}
/**
 * 優雅關閉處理器
 */
export declare class GracefulShutdown {
    private static isShuttingDown;
    private static connections;
    /**
     * 註冊需要關閉的連接
     */
    static registerConnection(name: string, closeFunction: () => Promise<void>): void;
    /**
     * 開始優雅關閉
     */
    static shutdown(signal: string): Promise<void>;
    /**
     * 設置信號處理器
     */
    static setupSignalHandlers(): void;
}
declare const _default: {
    DeploymentChecker: typeof DeploymentChecker;
    HealthChecker: typeof HealthChecker;
    GracefulShutdown: typeof GracefulShutdown;
};
export default _default;
//# sourceMappingURL=deployment.d.ts.map