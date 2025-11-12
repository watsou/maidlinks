export declare class SystemMonitor {
    private static instance;
    private metrics;
    private startTime;
    private constructor();
    static getInstance(): SystemMonitor;
    private initializeMetrics;
    recordRequest(success: boolean, responseTime: number): void;
    recordUserActivity(activity: 'registration' | 'login_attempt' | 'login_success'): void;
    updateActiveUsers(count: number): void;
    updateSystemMetrics(): void;
    getMetrics(): Record<string, any>;
    getHealthStatus(): {
        status: 'healthy' | 'degraded' | 'unhealthy';
        checks: Record<string, boolean>;
        metrics: Record<string, any>;
    };
    private checkMemoryUsage;
    private checkErrorRate;
    private startPeriodicReporting;
    resetMetrics(): void;
}
export declare function performanceMonitor(target: any, propertyName: string, descriptor: PropertyDescriptor): PropertyDescriptor;
export declare class BusinessMetrics {
    private static metrics;
    static recordEvent(event: string, value?: number): void;
    static getMetrics(): Record<string, number>;
    static resetMetrics(): void;
    static recordUserRegistration(userType: 'employer' | 'helper'): void;
    static recordSuccessfulLogin(userType: 'employer' | 'helper'): void;
    static recordProfileCompletion(userType: 'employer' | 'helper'): void;
    static recordSearch(filters: any): void;
    static recordMessage(): void;
    static recordFileUpload(fileType: string): void;
}
export declare class AlertSystem {
    private static thresholds;
    static checkThresholds(): void;
    private static triggerAlert;
}
export declare const systemMonitor: SystemMonitor;
declare const _default: {
    SystemMonitor: typeof SystemMonitor;
    performanceMonitor: typeof performanceMonitor;
    BusinessMetrics: typeof BusinessMetrics;
    AlertSystem: typeof AlertSystem;
    systemMonitor: SystemMonitor;
};
export default _default;
//# sourceMappingURL=monitoring.d.ts.map