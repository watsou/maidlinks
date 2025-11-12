interface PoolConfig {
    connectionString?: string;
    ssl?: any;
    max?: number;
    idleTimeoutMillis?: number;
    connectionTimeoutMillis?: number;
}
interface QueryResult {
    rows: any[];
    rowCount: number;
}
declare class MockPool {
    constructor(config?: PoolConfig);
    connect(): Promise<any>;
    query(text: string, params?: any[]): Promise<QueryResult>;
    end(): Promise<void>;
}
declare class MockRedisClient {
    connect(): Promise<void>;
    quit(): Promise<void>;
    on(event: string, listener: (...args: any[]) => void): void;
}
export declare const db: MockPool;
export declare const initRedis: () => Promise<MockRedisClient>;
export declare const getRedisClient: () => MockRedisClient;
export declare const testDatabaseConnection: () => Promise<boolean>;
export declare const closeDatabaseConnections: () => Promise<void>;
export {};
//# sourceMappingURL=database.simple.d.ts.map