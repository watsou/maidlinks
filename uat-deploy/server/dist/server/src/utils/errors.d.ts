export declare class AppError extends Error {
    readonly statusCode: number;
    readonly isOperational: boolean;
    readonly errorCode: string;
    readonly details?: any;
    constructor(message: string, statusCode?: number, errorCode?: string, isOperational?: boolean, details?: any);
}
export declare class ValidationError extends AppError {
    constructor(message: string, details?: any);
}
export declare class AuthenticationError extends AppError {
    constructor(message?: string);
}
export declare class AuthorizationError extends AppError {
    constructor(message?: string);
}
export declare class NotFoundError extends AppError {
    constructor(resource?: string);
}
export declare class ConflictError extends AppError {
    constructor(message: string);
}
export declare class RateLimitError extends AppError {
    constructor(message?: string);
}
export declare class ExternalServiceError extends AppError {
    constructor(service: string, message?: string);
}
export declare class DatabaseError extends AppError {
    constructor(message: string, details?: any);
}
export declare class FileProcessingError extends AppError {
    constructor(message: string, details?: any);
}
export declare class ErrorHandler {
    static handleOperationalError(error: AppError): {
        success: false;
        message: string;
        errorCode: string;
        details?: any;
    };
    static handleProgrammerError(error: Error): {
        success: false;
        message: string;
        errorCode: string;
    };
    static handleDatabaseError(error: any): AppError;
    static handleJWTError(error: any): AppError;
    static handleMulterError(error: any): AppError;
    static handleExternalAPIError(service: string, error: any): AppError;
}
export declare const formatErrorResponse: (error: AppError | Error) => {
    success: false;
    message: string;
    errorCode: string;
};
export declare const asyncHandler: (fn: Function) => (req: any, res: any, next: any) => void;
export declare const isOperationalError: (error: Error) => boolean;
export declare class ErrorStats {
    private static errorCounts;
    private static lastReset;
    static recordError(errorCode: string): void;
    static getStats(): Record<string, number>;
    static resetStats(): void;
}
declare const _default: {
    AppError: typeof AppError;
    ValidationError: typeof ValidationError;
    AuthenticationError: typeof AuthenticationError;
    AuthorizationError: typeof AuthorizationError;
    NotFoundError: typeof NotFoundError;
    ConflictError: typeof ConflictError;
    RateLimitError: typeof RateLimitError;
    ExternalServiceError: typeof ExternalServiceError;
    DatabaseError: typeof DatabaseError;
    FileProcessingError: typeof FileProcessingError;
    ErrorHandler: typeof ErrorHandler;
    formatErrorResponse: (error: AppError | Error) => {
        success: false;
        message: string;
        errorCode: string;
    };
    asyncHandler: (fn: Function) => (req: any, res: any, next: any) => void;
    isOperationalError: (error: Error) => boolean;
    ErrorStats: typeof ErrorStats;
};
export default _default;
//# sourceMappingURL=errors.d.ts.map