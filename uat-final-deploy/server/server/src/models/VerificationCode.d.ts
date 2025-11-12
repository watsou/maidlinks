export interface VerificationCodeData {
    id: string;
    phoneNumber: string;
    code: string;
    expiresAt: Date;
    usedAt?: Date;
    attempts: number;
    createdAt: Date;
}
export declare class VerificationCodeModel {
    static create(phoneNumber: string, code: string, expiresAt: Date): Promise<VerificationCodeData>;
    static verify(phoneNumber: string, code: string): Promise<{
        isValid: boolean;
        isExpired: boolean;
        attempts: number;
        maxAttemptsReached: boolean;
    }>;
    static canSendNewCode(phoneNumber: string): Promise<{
        canSend: boolean;
        waitTime: number;
        reason?: string;
    }>;
    static clearExpiredCodes(phoneNumber?: string): Promise<number>;
    static generateCode(): string;
    static getStats(): Promise<{
        totalCodes: number;
        usedCodes: number;
        expiredCodes: number;
        successRate: number;
    }>;
}
//# sourceMappingURL=VerificationCode.d.ts.map