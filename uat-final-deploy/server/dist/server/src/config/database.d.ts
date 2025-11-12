import { Pool } from 'pg';
import { RedisClientType } from 'redis';
export declare const db: Pool;
export declare const pool: Pool;
export declare const initRedis: () => Promise<RedisClientType>;
export declare const getRedisClient: () => RedisClientType;
export declare const testDatabaseConnection: () => Promise<boolean>;
export declare const closeDatabaseConnections: () => Promise<void>;
//# sourceMappingURL=database.d.ts.map