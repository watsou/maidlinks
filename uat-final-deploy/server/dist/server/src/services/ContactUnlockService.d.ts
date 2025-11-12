import { ContactUnlockRecord } from '../models/ContactUnlock';
export interface ContactInfo {
    phoneNumber?: string;
    email?: string;
    whatsappNumber?: string;
    isUnlocked: boolean;
    unlockedAt?: Date;
    subscriptionEndDate?: Date;
}
export interface UnlockStats {
    totalUnlocks: number;
    activeUnlocks: number;
    unlocksByMethod: Record<string, number>;
    remainingUnlocks?: number;
}
export declare class ContactUnlockService {
    /**
     * 解鎖外傭聯繫方式
     */
    static unlockContact(employerId: string, helperId: string, contactMethod?: 'phone' | 'email' | 'whatsapp'): Promise<{
        success: boolean;
        unlockRecord?: ContactUnlockRecord;
        contactInfo?: ContactInfo;
        message: string;
    }>;
    /**
     * 獲取外傭聯繫方式（僅限已解鎖）
     */
    static getHelperContactInfo(employerId: string, helperId: string): Promise<ContactInfo>;
    /**
     * 檢查聯繫方式是否已解鎖
     */
    static isContactUnlocked(employerId: string, helperId: string): Promise<boolean>;
    /**
     * 獲取僱主已解鎖的聯繫方式列表
     */
    static getUnlockedContacts(employerId: string, limit?: number, offset?: number): Promise<{
        contacts: ContactUnlockRecord[];
        total: number;
        hasMore: boolean;
    }>;
    /**
     * 獲取解鎖統計
     */
    static getUnlockStats(employerId: string): Promise<UnlockStats>;
    /**
     * 處理訂閱到期，停用相關的聯繫方式解鎖
     */
    static handleSubscriptionExpiry(): Promise<{
        deactivatedCount: number;
        affectedEmployers: string[];
    }>;
    /**
     * 發送續費提醒給即將到期的訂閱用戶
     */
    static sendRenewalReminders(): Promise<{
        remindersSent: number;
        errors: number;
    }>;
    /**
     * 發送續費通知（可以整合推播通知或郵件服務）
     */
    private static sendRenewalNotification;
    /**
     * 批量檢查多個外傭的解鎖狀態
     */
    static checkMultipleUnlockStatus(employerId: string, helperIds: string[]): Promise<Record<string, boolean>>;
}
export default ContactUnlockService;
//# sourceMappingURL=ContactUnlockService.d.ts.map