import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
export declare const globalErrorHandler: (error: Error | AppError, req: Request, res: Response, next: NextFunction) => void;
export declare const notFoundHandler: (req: Request, res: Response, next: NextFunction) => void;
export declare const handleUncaughtException: () => void;
export declare const handleUnhandledRejection: () => void;
export declare const validationErrorHandler: (validationResult: any, req: Request, res: Response, next: NextFunction) => void;
export declare const rateLimitErrorHandler: (req: Request, res: Response) => void;
export declare const securityErrorHandler: (type: string, details: any, req: Request, res: Response) => void;
export declare const errorRecoveryMiddleware: (error: Error, req: Request, res: Response, next: NextFunction) => void;
export declare const healthCheckErrorHandler: (error: any) => {
    status: string;
    errors: string[];
};
export declare class ErrorMonitor {
    private static errorThreshold;
    private static errorCount;
    private static lastReset;
    static recordError(): void;
    private static triggerAlert;
    static getErrorRate(): number;
}
declare const _default: {
    globalErrorHandler: (error: Error | AppError, req: Request, res: Response, next: NextFunction) => void;
    notFoundHandler: (req: Request, res: Response, next: NextFunction) => void;
    handleUncaughtException: () => void;
    handleUnhandledRejection: () => void;
    validationErrorHandler: (validationResult: any, req: Request, res: Response, next: NextFunction) => void;
    rateLimitErrorHandler: (req: Request, res: Response) => void;
    securityErrorHandler: (type: string, details: any, req: Request, res: Response) => void;
    errorRecoveryMiddleware: (error: Error, req: Request, res: Response, next: NextFunction) => void;
    healthCheckErrorHandler: (error: any) => {
        status: string;
        errors: string[];
    };
    ErrorMonitor: typeof ErrorMonitor;
};
export default _default;
//# sourceMappingURL=errorHandler.d.ts.map