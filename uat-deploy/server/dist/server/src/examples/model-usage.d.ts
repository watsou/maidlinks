/**
 * 資料模型使用範例
 *
 * 這個檔案展示如何使用我們建立的資料模型
 */
export declare function createUserExample(): Promise<{
    helperUser: import("@shared/types").User;
    helperProfile: import("@shared/types").HelperProfile;
    employerUser: import("@shared/types").User;
    employerProfile: import("@shared/types").EmployerProfile;
}>;
export declare function searchHelpersExample(): Promise<import("@shared/types").HelperProfile[]>;
export declare function updateUserExample(userId: string): Promise<import("@shared/types").User | null>;
export declare function contactManagementExample(employerId: string, helperId: string): Promise<{
    contactRecord: import("@shared/types").ContactRecord;
    contactHistory: import("@shared/types").ContactRecord[];
    stats: {
        totalContacts: number;
        pendingReplies: number;
        hiredHelpers: number;
        activeConversations: number;
    };
}>;
export declare function validationExample(): void;
export declare function runModelExamples(): Promise<void>;
//# sourceMappingURL=model-usage.d.ts.map