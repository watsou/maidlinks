import { PersonalityAssessment } from '../models/PersonalityAssessment';
import { DynamicForm, DynamicFormResponse } from '../models/DynamicForm';
import { UserLanguagePreference } from '../models/MultilingualContent';
import { UserLocationHistory, IPGeolocationRecord } from '../models/Geolocation';
import { ContactUnlockRecord } from '../models/ContactUnlock';
import { PrivacyConsent } from '../models/PrivacyConsent';
import { EnhancedMatchResult } from './EnhancedMatchingService';
/**
 * 擴展功能服務 - 整合 AI 性格分析、動態表單、多語言和地理定位功能
 */
export declare class ExtendedFeaturesService {
    /**
     * 創建或更新用戶性格評估
     */
    static createPersonalityAssessment(userId: string, assessmentData: {
        assessmentType: 'mbti' | 'big5' | 'custom';
        personalityType?: string;
        traits?: Record<string, number>;
    }): Promise<PersonalityAssessment>;
    /**
     * 獲取性格匹配建議
     */
    static getPersonalityMatchAdvice(employerUserId: string, helperUserId: string): Promise<{
        compatibilityScore: number;
        description: string;
        workingTips: string;
    } | null>;
    /**
     * 為用戶類型創建動態表單
     */
    static createDynamicForm(formData: {
        formName: string;
        formType: 'helper_profile' | 'employer_preferences' | 'custom';
        targetUserType: 'employer' | 'helper' | 'both';
        createdBy?: string;
    }, fields: Array<{
        fieldName: string;
        fieldType: 'text' | 'number' | 'select' | 'multiselect' | 'checkbox' | 'radio' | 'textarea' | 'date' | 'file';
        fieldLabel: Record<string, string>;
        fieldOptions?: Record<string, any>;
        validationRules?: Record<string, any>;
        isRequired?: boolean;
        displayOrder?: number;
    }>): Promise<DynamicForm>;
    /**
     * 提交用戶的動態表單回答
     */
    static submitDynamicFormResponses(userId: string, formId: string, responses: Record<string, any>): Promise<DynamicFormResponse[]>;
    /**
     * 設定用戶語言偏好
     */
    static setUserLanguage(userId: string, preferredLanguage: string, fallbackLanguage?: string): Promise<UserLanguagePreference>;
    /**
     * 獲取本地化內容
     */
    static getLocalizedContent(userId: string | null, contentKeys: string[]): Promise<Record<string, string>>;
    /**
     * 批量創建多語言內容
     */
    static createMultilingualContent(contents: Array<{
        contentKey: string;
        contentType: 'label' | 'option' | 'message' | 'description' | 'help_text';
        translations: Record<string, string>;
    }>): Promise<void>;
    /**
     * 記錄用戶 IP 地理定位
     */
    static recordUserIPLocation(userId: string, ipAddress: string, locationData?: {
        countryCode?: string;
        countryName?: string;
        region?: string;
        city?: string;
        latitude?: number;
        longitude?: number;
        timezone?: string;
        isp?: string;
    }): Promise<IPGeolocationRecord>;
    /**
     * 更新用戶當前位置
     */
    static updateUserCurrentLocation(userId: string, locationData: {
        locationType: 'ip_based' | 'gps' | 'manual' | 'inferred';
        countryCode?: string;
        region?: string;
        city?: string;
        latitude?: number;
        longitude?: number;
        accuracyLevel: 'country' | 'region' | 'city' | 'precise';
        confidenceScore: number;
        sourceInfo?: Record<string, any>;
    }): Promise<UserLocationHistory>;
    /**
     * 檢測可疑位置變更
     */
    static detectSuspiciousActivity(userId: string): Promise<{
        isSuspicious: boolean;
        reasons: string[];
        recommendedActions: string[];
    }>;
    /**
     * 解鎖外傭聯繫方式
     */
    static unlockHelperContact(employerId: string, helperId: string, subscriptionId: string, contactMethod?: 'phone' | 'email' | 'whatsapp'): Promise<ContactUnlockRecord>;
    /**
     * 獲取外傭聯繫方式（僅限已解鎖）
     */
    static getHelperContactInfo(employerId: string, helperId: string): Promise<{
        phoneNumber?: string;
        email?: string;
        isUnlocked: boolean;
    }>;
    /**
     * 檢查聯繫方式是否已解鎖
     */
    static isContactUnlocked(employerId: string, helperId: string): Promise<boolean>;
    /**
     * 設定用戶隱私同意
     */
    static setPrivacyConsent(userId: string, consentType: 'location_tracking' | 'personality_analysis' | 'data_analytics', isGranted: boolean, policyVersion?: string): Promise<PrivacyConsent>;
    /**
     * 檢查用戶是否同意特定隱私政策
     */
    static hasPrivacyConsent(userId: string, consentType: 'location_tracking' | 'personality_analysis' | 'data_analytics'): Promise<boolean>;
    /**
     * 獲取用戶所有隱私同意狀態
     */
    static getUserPrivacyConsents(userId: string): Promise<PrivacyConsent[]>;
    /**
     * 獲取用戶的完整擴展檔案資訊
     */
    static getUserExtendedProfile(userId: string, requestingUserId?: string): Promise<{
        personalityAssessment?: PersonalityAssessment;
        dynamicFormData: Record<string, any>;
        languagePreference?: UserLanguagePreference;
        currentLocation?: UserLocationHistory;
        locationHistory: UserLocationHistory[];
        privacyConsents: PrivacyConsent[];
        unlockedContacts?: ContactUnlockRecord[];
    }>;
    /**
     * 智能匹配增強 - 使用新的增強匹配服務
     */
    static enhancedMatching(employerUserId: string, helpers: any[]): Promise<EnhancedMatchResult[]>;
    /**
     * 單個外傭的匹配分析（向後相容）
     */
    static singleHelperMatching(employerUserId: string, helperUserId: string): Promise<{
        baseMatchScore: number;
        personalityBonus: number;
        locationBonus: number;
        dynamicFormBonus: number;
        totalScore: number;
        recommendations: string[];
    }>;
}
export default ExtendedFeaturesService;
//# sourceMappingURL=ExtendedFeaturesService.d.ts.map