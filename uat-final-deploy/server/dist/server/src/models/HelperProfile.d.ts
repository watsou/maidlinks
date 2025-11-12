import { HelperProfile as HelperProfileType } from '@shared/types';
export declare class HelperProfileModel {
    static create(profileData: {
        userId: string;
        name: string;
        age?: number;
        nationality?: string;
        languages?: string[];
        yearsOfExperience?: number;
        skills?: string[];
        bio?: string;
        hourlyRate?: number;
        availability?: string;
    }): Promise<HelperProfileType>;
    static findByUserId(userId: string): Promise<HelperProfileType | null>;
    static search(criteria: {
        nationality?: string[];
        ageRange?: {
            min: number;
            max: number;
        };
        experienceLevel?: 'beginner' | 'intermediate' | 'experienced';
        skills?: string[];
        languages?: string[];
        minReplyRate?: number;
        limit?: number;
        offset?: number;
    }): Promise<HelperProfileType[]>;
    static update(userId: string, updates: Partial<HelperProfileType>): Promise<HelperProfileType | null>;
    static updateReplyRate(userId: string, replyRate: number): Promise<void>;
    static delete(userId: string): Promise<boolean>;
    static getFeatured(limit?: number): Promise<HelperProfileType[]>;
    static calculateProfileCompleteness(profile: HelperProfileType): number;
    static exists(userId: string): Promise<boolean>;
    static serialize(profile: HelperProfileType, includePrivateInfo?: boolean): Partial<HelperProfileType>;
    private static mapRowToProfile;
    static validateProfileData(profileData: Partial<HelperProfileType>): void;
}
//# sourceMappingURL=HelperProfile.d.ts.map