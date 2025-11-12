import { User as UserType } from '@shared/types';
export declare class UserModel {
    static create(userData: {
        phoneNumber?: string;
        userType: 'employer' | 'helper';
        facebookId?: string;
        email?: string;
        isVerified?: boolean;
    }): Promise<UserType>;
    static findByPhoneNumber(phoneNumber: string): Promise<UserType | null>;
    static findByFacebookId(facebookId: string): Promise<UserType | null>;
    static findByEmail(email: string): Promise<UserType | null>;
    static findById(id: string): Promise<UserType | null>;
    static update(id: string, updates: Partial<UserType>): Promise<UserType | null>;
    static updateLastLogin(id: string): Promise<void>;
    static verify(id: string): Promise<boolean>;
    static delete(id: string): Promise<boolean>;
    static getStats(): Promise<{
        totalUsers: number;
        employers: number;
        helpers: number;
        verifiedUsers: number;
    }>;
    static exists(id: string): Promise<boolean>;
    static serialize(user: UserType): Omit<UserType, 'lastLoginAt'>;
    private static mapRowToUser;
    static validateUserData(userData: Partial<UserType>): void;
}
//# sourceMappingURL=User.d.ts.map