// 臨時類型聲明檔案，用於解決依賴項目未安裝的問題

declare module 'pg' {
  export interface PoolConfig {
    connectionString?: string;
    ssl?: any;
    max?: number;
    idleTimeoutMillis?: number;
    connectionTimeoutMillis?: number;
  }

  export class Pool {
    constructor(config?: PoolConfig);
    connect(): Promise<any>;
    query(text: string, params?: any[]): Promise<any>;
    end(): Promise<void>;
  }

  export interface QueryResult {
    rows: any[];
    rowCount: number;
  }
}

declare module 'redis' {
  export interface RedisClientType {
    connect(): Promise<void>;
    quit(): Promise<void>;
    on(event: string, listener: (...args: any[]) => void): void;
  }

  export function createClient(options?: any): RedisClientType;
}

declare module 'dotenv' {
  export function config(): void;
}

declare module 'express' {
  export interface Request {
    [key: string]: any;
  }

  export interface Response {
    json(obj: any): Response;
    status(code: number): Response;
    send(data?: any): Response;
    [key: string]: any;
  }

  export interface NextFunction {
    (err?: any): void;
  }

  export interface Application {
    use(...args: any[]): Application;
    get(path: string, ...handlers: any[]): Application;
    post(path: string, ...handlers: any[]): Application;
    put(path: string, ...handlers: any[]): Application;
    delete(path: string, ...handlers: any[]): Application;
    listen(port: number, callback?: () => void): any;
    [key: string]: any;
  }

  export interface Express extends Application {
    json(options?: any): any;
    urlencoded(options?: any): any;
    static(path: string): any;
  }

  interface ExpressStatic extends Express {
    (): Application;
    json(options?: any): any;
    urlencoded(options?: any): any;
    static(path: string): any;
  }

  const express: ExpressStatic;
  export default express;
}

declare module 'cors' {
  export default function cors(options?: any): any;
}

declare module 'helmet' {
  export default function helmet(): any;
}

declare module 'http' {
  export function createServer(app?: any): any;
}

// Node.js 全域變數聲明
declare global {
  namespace NodeJS {
    interface ProcessEnv {
      DATABASE_URL?: string;
      REDIS_URL?: string;
      NODE_ENV?: string;
      PORT?: string;
      CORS_ORIGIN?: string;
    }
  }

  var process: {
    env: NodeJS.ProcessEnv;
    cwd(): string;
    exit(code?: number): never;
    on(event: string, listener: (...args: any[]) => void): void;
  };

  var console: {
    log(...args: any[]): void;
    error(...args: any[]): void;
    warn(...args: any[]): void;
    info(...args: any[]): void;
  };
}

export {};