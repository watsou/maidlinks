export interface ContactUnlockRecord {
    id: string;
    employerId: string;
    helperId: string;
    subscriptionId: string;
    contactMethod: 'phone' | 'email' | 'whatsapp';
    unlockedAt: Date;
    isActive: boolean;
    createdAt: Date;
}
export declare class ContactUnlockModel {
    /**
     * 解鎖外傭聯繫方式
     */
    static unlockContact(unlockData: {
        employerId: string;
        helperId: string;
        subscriptionId: string;
        contactMethod?: 'phone' | 'email' | 'whatsapp';
    }): Promise<ContactUnlockRecord>;
    /**
     * 檢查僱主是否已解鎖特定外傭的聯繫方式
     */
    static isContactUnlocked(employerId: string, helperId: string): Promise<boolean>;
    /**
     * 獲取僱主已解鎖的聯繫方式列表
     */
    static getUnlockedContacts(employerId: string, limit?: number): Promise<ContactUnlockRecord[]>;
    /**
     * 獲取外傭的聯繫方式（僅限已解鎖的僱主）
     */
    static getHelperContactInfo(employerId: string, helperId: string): Promise<{
        phoneNumber?: string;
        email?: string;
        isUnlocked: boolean;
    }>;
    /**
     * 獲取解鎖統計
     */
    static getUnlockStats(employerId?: string): Promise<{
        totalUnlocks: number;
        activeUnlocks: number;
        unlocksByMethod: Record<string, number>;
    }>;
    /**
     * 根據 ID 獲取解鎖記錄
     */
    static getById(id: string): Promise<ContactUnlockRecord>;
    /**
     * 停用解鎖記錄（當訂閱過期時）
     */
    static deactivateExpiredUnlocks(): Promise<number>;
    /**
     * 映射資料庫行到 ContactUnlockRecord 物件
     */
    private static mapRowToUnlockRecord;
}
export default ContactUnlockModel;
//# sourceMappingURL=ContactUnlock.d.ts.map