import { EmployerProfile as EmployerProfileType, ContactRecord } from '@shared/types';
export declare class EmployerProfileModel {
    static create(profileData: {
        userId: string;
        companyName?: string;
        contactPerson?: string;
        address?: string;
        preferences?: EmployerProfileType['preferences'];
    }): Promise<EmployerProfileType>;
    static findByUserId(userId: string): Promise<EmployerProfileType | null>;
    static update(userId: string, updates: Partial<EmployerProfileType>): Promise<EmployerProfileType | null>;
    static addContactRecord(employerId: string, helperId: string): Promise<ContactRecord>;
    static updateContactStatus(employerId: string, helperId: string, status: 'contacted' | 'replied' | 'hired' | 'declined'): Promise<boolean>;
    static getContactHistory(employerId: string, limit?: number): Promise<ContactRecord[]>;
    static delete(userId: string): Promise<boolean>;
    static getStats(employerId: string): Promise<{
        totalContacts: number;
        pendingReplies: number;
        hiredHelpers: number;
        activeConversations: number;
    }>;
    static exists(userId: string): Promise<boolean>;
    static serialize(profile: EmployerProfileType): Partial<EmployerProfileType>;
    private static mapRowToProfile;
    static validateProfileData(profileData: Partial<EmployerProfileType>): void;
}
//# sourceMappingURL=EmployerProfile.d.ts.map