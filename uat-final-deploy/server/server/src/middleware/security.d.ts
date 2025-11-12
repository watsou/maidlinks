import { Request, Response, NextFunction } from 'express';
declare class SecurityMonitor {
    private static suspiciousActivities;
    private static blockedIPs;
    private static failedAttempts;
    static recordSuspiciousActivity(req: Request, activity: string, severity?: 'low' | 'medium' | 'high'): void;
    private static checkForBlocking;
    static isIPBlocked(ip: string): boolean;
    static recordFailedAttempt(identifier: string): void;
    static getFailedAttempts(identifier: string): number;
    static getSecurityStats(): {
        blockedIPs: number;
        suspiciousActivities: number;
        failedAttempts: number;
    };
}
export declare const ipBlockingMiddleware: (req: Request, res: Response, next: NextFunction) => void;
export declare const authRateLimit: import("express-rate-limit").RateLimitRequestHandler;
export declare const apiRateLimit: import("express-rate-limit").RateLimitRequestHandler;
export declare const fileUploadRateLimit: import("express-rate-limit").RateLimitRequestHandler;
export declare const slowDownMiddleware: import("express-rate-limit").RateLimitRequestHandler;
export declare const requestSizeLimit: (maxSize: number) => (req: Request, res: Response, next: NextFunction) => void;
export declare const sqlInjectionDetection: (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
export declare const xssProtection: (req: Request, res: Response, next: NextFunction) => void;
export declare const anomalyDetection: (req: Request, res: Response, next: NextFunction) => void;
export declare const csrfProtection: (req: Request, res: Response, next: NextFunction) => void | Response<any, Record<string, any>>;
export declare const securityHeaders: (req: Request, res: Response, next: NextFunction) => void;
export { SecurityMonitor };
declare const _default: {
    ipBlockingMiddleware: (req: Request, res: Response, next: NextFunction) => void;
    authRateLimit: import("express-rate-limit").RateLimitRequestHandler;
    apiRateLimit: import("express-rate-limit").RateLimitRequestHandler;
    fileUploadRateLimit: import("express-rate-limit").RateLimitRequestHandler;
    slowDownMiddleware: import("express-rate-limit").RateLimitRequestHandler;
    requestSizeLimit: (maxSize: number) => (req: Request, res: Response, next: NextFunction) => void;
    sqlInjectionDetection: (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
    xssProtection: (req: Request, res: Response, next: NextFunction) => void;
    anomalyDetection: (req: Request, res: Response, next: NextFunction) => void;
    csrfProtection: (req: Request, res: Response, next: NextFunction) => void | Response<any, Record<string, any>>;
    securityHeaders: (req: Request, res: Response, next: NextFunction) => void;
    SecurityMonitor: typeof SecurityMonitor;
};
export default _default;
//# sourceMappingURL=security.d.ts.map