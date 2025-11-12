export declare enum LogLevel {
    ERROR = "error",
    WARN = "warn",
    INFO = "info",
    HTTP = "http",
    DEBUG = "debug"
}
export declare class Logger {
    private static instance;
    private winston;
    private constructor();
    static getInstance(): Logger;
    error(message: string, error?: Error | any, meta?: any): void;
    warn(message: string, meta?: any): void;
    info(message: string, meta?: any): void;
    http(message: string, meta?: any): void;
    debug(message: string, meta?: any): void;
    userAction(userId: string, action: string, details?: any): void;
    security(event: string, details: any): void;
    performance(operation: string, duration: number, meta?: any): void;
    business(event: string, data: any): void;
}
export declare const logger: Logger;
export declare const requestLogger: (req: any, res: any, next: any) => void;
export default logger;
//# sourceMappingURL=logger.d.ts.map