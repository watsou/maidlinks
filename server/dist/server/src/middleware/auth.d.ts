import { Request, Response, NextFunction } from 'express';
import { User } from '@shared/types';
declare global {
    namespace Express {
        interface Request {
            user?: User;
            token?: string;
        }
    }
}
/**
 * JWT 驗證中間件
 */
export declare const authenticateToken: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * 可選的 JWT 驗證中間件（不強制要求登入）
 */
export declare const optionalAuth: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * 檢查用戶類型的中間件
 */
export declare const requireUserType: (userType: "employer" | "helper") => (req: Request, res: Response, next: NextFunction) => void;
/**
 * 檢查用戶是否已驗證的中間件
 */
export declare const requireVerified: (req: Request, res: Response, next: NextFunction) => void;
/**
 * 檢查是否為資源擁有者的中間件
 */
export declare const requireOwnership: (userIdParam?: string) => (req: Request, res: Response, next: NextFunction) => void;
/**
 * 速率限制中間件（基於用戶）
 */
export declare const createUserRateLimit: (maxRequests: number, windowMs: number) => (req: Request, res: Response, next: NextFunction) => void;
/**
 * 錯誤處理中間件
 */
export declare const authErrorHandler: (error: any, req: Request, res: Response, next: NextFunction) => void;
//# sourceMappingURL=auth.d.ts.map