export interface PrivacyConsent {
    id: string;
    userId: string;
    consentType: 'location_tracking' | 'personality_analysis' | 'data_analytics';
    isGranted: boolean;
    grantedAt?: Date;
    revokedAt?: Date;
    policyVersion: string;
    createdAt: Date;
    updatedAt: Date;
}
export declare class PrivacyConsentModel {
    /**
     * 設定用戶隱私同意
     */
    static setConsent(consentData: {
        userId: string;
        consentType: PrivacyConsent['consentType'];
        isGranted: boolean;
        policyVersion?: string;
    }): Promise<PrivacyConsent>;
    /**
     * 獲取用戶的隱私同意狀態
     */
    static getUserConsents(userId: string): Promise<PrivacyConsent[]>;
    /**
     * 檢查特定同意是否已授予
     */
    static hasConsent(userId: string, consentType: PrivacyConsent['consentType']): Promise<boolean>;
    /**
     * 撤銷所有同意
     */
    static revokeAllConsents(userId: string): Promise<number>;
    /**
     * 映射資料庫行到 PrivacyConsent 物件
     */
    private static mapRowToConsent;
}
export default PrivacyConsentModel;
//# sourceMappingURL=PrivacyConsent.d.ts.map