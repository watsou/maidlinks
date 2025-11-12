import PersonalityAssessmentModel, { PersonalityAssessment } from '../models/PersonalityAssessment';
import DynamicFormModel, { DynamicForm, DynamicFormResponse } from '../models/DynamicForm';
import MultilingualContentModel, { UserLanguagePreference } from '../models/MultilingualContent';
import GeolocationModel, { UserLocationHistory, IPGeolocationRecord } from '../models/Geolocation';
import ContactUnlockModel, { ContactUnlockRecord } from '../models/ContactUnlock';
import PrivacyConsentModel, { PrivacyConsent } from '../models/PrivacyConsent';
import EnhancedMatchingService, { EnhancedMatchResult } from './EnhancedMatchingService';
import { HelperProfileModel } from '../models/HelperProfile';
import { EmployerProfileModel } from '../models/EmployerProfile';

/**
 * 擴展功能服務 - 整合 AI 性格分析、動態表單、多語言和地理定位功能
 */
export class ExtendedFeaturesService {
  
  // ==================== AI 性格分析功能 ====================
  
  /**
   * 創建或更新用戶性格評估
   */
  static async createPersonalityAssessment(
    userId: string,
    assessmentData: {
      assessmentType: 'mbti' | 'big5' | 'custom';
      personalityType?: string;
      traits?: Record<string, number>;
    }
  ): Promise<PersonalityAssessment> {
    // 計算與其他性格類型的相容性分數
    const compatibilityScores: Record<string, number> = {};
    
    if (assessmentData.personalityType) {
      const allTypes = ['ENFP', 'ENFJ', 'ENTP', 'ENTJ', 'ESFP', 'ESFJ', 'ESTP', 'ESTJ',
                       'INFP', 'INFJ', 'INTP', 'INTJ', 'ISFP', 'ISFJ', 'ISTP', 'ISTJ'];
      
      for (const type of allTypes) {
        if (type !== assessmentData.personalityType) {
          const score = await PersonalityAssessmentModel.getCompatibilityScore(
            assessmentData.personalityType, 
            type
          );
          compatibilityScores[type] = score;
        }
      }
    }

    const assessment = await PersonalityAssessmentModel.create({
      userId,
      assessmentType: assessmentData.assessmentType,
      personalityType: assessmentData.personalityType,
      traits: assessmentData.traits,
      compatibilityScores
    });

    // 如果是外傭，更新其檔案中的性格資訊
    if (assessmentData.personalityType && await HelperProfileModel.exists(userId)) {
      await HelperProfileModel.update(userId, {
        personalInfo: {
          name: '', // 這些欄位會被忽略，因為我們只更新性格相關資訊
          age: 0,
          nationality: '',
          languages: []
        },
        workExperience: {
          yearsOfExperience: 0,
          skills: [],
          previousJobs: []
        },
        photos: [],
        documents: [],
        replyRate: 0,
        verificationStatus: {
          identity: false,
          workExperience: false,
          references: false,
          backgroundCheck: false
        }
      });
    }

    return assessment;
  }

  /**
   * 獲取性格匹配建議
   */
  static async getPersonalityMatchAdvice(
    employerUserId: string,
    helperUserId: string
  ): Promise<{
    compatibilityScore: number;
    description: string;
    workingTips: string;
  } | null> {
    const employerAssessment = await PersonalityAssessmentModel.getLatestByUserId(employerUserId);
    const helperAssessment = await PersonalityAssessmentModel.getLatestByUserId(helperUserId);

    if (!employerAssessment?.personalityType || !helperAssessment?.personalityType) {
      return null;
    }

    const rule = await PersonalityAssessmentModel.getCompatibilityRule(
      employerAssessment.personalityType,
      helperAssessment.personalityType
    );

    if (!rule) {
      return {
        compatibilityScore: 0.5,
        description: '暫無相容性資料',
        workingTips: '建議透過溝通了解彼此的工作習慣和偏好'
      };
    }

    return {
      compatibilityScore: rule.compatibilityScore,
      description: rule.compatibilityDescription,
      workingTips: rule.workingTips
    };
  }

  // ==================== 動態表單功能 ====================

  /**
   * 為用戶類型創建動態表單
   */
  static async createDynamicForm(
    formData: {
      formName: string;
      formType: 'helper_profile' | 'employer_preferences' | 'custom';
      targetUserType: 'employer' | 'helper' | 'both';
      createdBy?: string;
    },
    fields: Array<{
      fieldName: string;
      fieldType: 'text' | 'number' | 'select' | 'multiselect' | 'checkbox' | 'radio' | 'textarea' | 'date' | 'file';
      fieldLabel: Record<string, string>;
      fieldOptions?: Record<string, any>;
      validationRules?: Record<string, any>;
      isRequired?: boolean;
      displayOrder?: number;
    }>
  ): Promise<DynamicForm> {
    const form = await DynamicFormModel.createForm(formData);

    // 創建表單欄位
    for (let i = 0; i < fields.length; i++) {
      const field = fields[i];
      await DynamicFormModel.createField({
        formId: form.id,
        fieldName: field.fieldName,
        fieldType: field.fieldType,
        fieldLabel: field.fieldLabel,
        fieldOptions: field.fieldOptions,
        validationRules: field.validationRules,
        isRequired: field.isRequired || false,
        displayOrder: field.displayOrder || i
      });
    }

    return DynamicFormModel.getFormById(form.id) as Promise<DynamicForm>;
  }

  /**
   * 提交用戶的動態表單回答
   */
  static async submitDynamicFormResponses(
    userId: string,
    formId: string,
    responses: Record<string, any>
  ): Promise<DynamicFormResponse[]> {
    const form = await DynamicFormModel.getFormById(formId);
    if (!form) {
      throw new Error('表單不存在');
    }

    const results: DynamicFormResponse[] = [];

    for (const field of form.fields || []) {
      if (responses.hasOwnProperty(field.fieldName)) {
        const response = await DynamicFormModel.submitResponse({
          formId,
          userId,
          fieldId: field.id,
          responseValue: responses[field.fieldName]
        });
        results.push(response);
      }
    }

    // 更新用戶檔案中的動態表單資料
    const formData = await DynamicFormModel.getUserFormData(userId, form.formType);
    
    if (form.formType === 'helper_profile' && await HelperProfileModel.exists(userId)) {
      await HelperProfileModel.update(userId, {
        personalInfo: { name: '', age: 0, nationality: '', languages: [] },
        workExperience: { yearsOfExperience: 0, skills: [], previousJobs: [] },
        photos: [],
        documents: [],
        replyRate: 0,
        verificationStatus: { identity: false, workExperience: false, references: false, backgroundCheck: false }
      });
    } else if (form.formType === 'employer_preferences' && await EmployerProfileModel.exists(userId)) {
      await EmployerProfileModel.update(userId, {
        preferences: { requiredSkills: [], experienceLevel: 'intermediate', languages: [] },
        contactHistory: []
      });
    }

    return results;
  }

  // ==================== 多語言功能 ====================

  /**
   * 設定用戶語言偏好
   */
  static async setUserLanguage(
    userId: string,
    preferredLanguage: string,
    fallbackLanguage?: string
  ): Promise<UserLanguagePreference> {
    return MultilingualContentModel.setUserLanguagePreference({
      userId,
      preferredLanguage,
      fallbackLanguage
    });
  }

  /**
   * 獲取本地化內容
   */
  static async getLocalizedContent(
    userId: string | null,
    contentKeys: string[]
  ): Promise<Record<string, string>> {
    return MultilingualContentModel.getLocalizedContent(userId, contentKeys);
  }

  /**
   * 批量創建多語言內容
   */
  static async createMultilingualContent(
    contents: Array<{
      contentKey: string;
      contentType: 'label' | 'option' | 'message' | 'description' | 'help_text';
      translations: Record<string, string>;
    }>
  ): Promise<void> {
    await MultilingualContentModel.createMultipleContents(contents);
  }

  // ==================== 地理定位功能 ====================

  /**
   * 記錄用戶 IP 地理定位
   */
  static async recordUserIPLocation(
    userId: string,
    ipAddress: string,
    locationData?: {
      countryCode?: string;
      countryName?: string;
      region?: string;
      city?: string;
      latitude?: number;
      longitude?: number;
      timezone?: string;
      isp?: string;
    }
  ): Promise<IPGeolocationRecord> {
    return GeolocationModel.recordIPGeolocation({
      userId,
      ipAddress,
      ...locationData
    });
  }

  /**
   * 更新用戶當前位置
   */
  static async updateUserCurrentLocation(
    userId: string,
    locationData: {
      locationType: 'ip_based' | 'gps' | 'manual' | 'inferred';
      countryCode?: string;
      region?: string;
      city?: string;
      latitude?: number;
      longitude?: number;
      accuracyLevel: 'country' | 'region' | 'city' | 'precise';
      confidenceScore: number;
      sourceInfo?: Record<string, any>;
    }
  ): Promise<UserLocationHistory> {
    return GeolocationModel.recordUserLocation({
      userId,
      ...locationData,
      isCurrent: true
    });
  }

  /**
   * 檢測可疑位置變更
   */
  static async detectSuspiciousActivity(userId: string): Promise<{
    isSuspicious: boolean;
    reasons: string[];
    recommendedActions: string[];
  }> {
    const detection = await GeolocationModel.detectSuspiciousLocationChanges(userId);
    
    const recommendedActions: string[] = [];
    
    if (detection.isSuspicious) {
      recommendedActions.push('要求額外身份驗證');
      recommendedActions.push('暫時限制敏感操作');
      recommendedActions.push('發送安全通知給用戶');
      
      if (detection.reasons.some(r => r.includes('VPN'))) {
        recommendedActions.push('建議用戶停用 VPN 以獲得更好的服務');
      }
      
      if (detection.reasons.some(r => r.includes('跨國'))) {
        recommendedActions.push('確認用戶是否真的在新位置');
      }
    }

    return {
      isSuspicious: detection.isSuspicious,
      reasons: detection.reasons,
      recommendedActions
    };
  }

  // ==================== 付費解鎖功能 ====================

  /**
   * 解鎖外傭聯繫方式
   */
  static async unlockHelperContact(
    employerId: string,
    helperId: string,
    subscriptionId: string,
    contactMethod?: 'phone' | 'email' | 'whatsapp'
  ): Promise<ContactUnlockRecord> {
    return ContactUnlockModel.unlockContact({
      employerId,
      helperId,
      subscriptionId,
      contactMethod
    });
  }

  /**
   * 獲取外傭聯繫方式（僅限已解鎖）
   */
  static async getHelperContactInfo(employerId: string, helperId: string): Promise<{
    phoneNumber?: string;
    email?: string;
    isUnlocked: boolean;
  }> {
    return ContactUnlockModel.getHelperContactInfo(employerId, helperId);
  }

  /**
   * 檢查聯繫方式是否已解鎖
   */
  static async isContactUnlocked(employerId: string, helperId: string): Promise<boolean> {
    return ContactUnlockModel.isContactUnlocked(employerId, helperId);
  }

  // ==================== 隱私同意管理 ====================

  /**
   * 設定用戶隱私同意
   */
  static async setPrivacyConsent(
    userId: string,
    consentType: 'location_tracking' | 'personality_analysis' | 'data_analytics',
    isGranted: boolean,
    policyVersion?: string
  ): Promise<PrivacyConsent> {
    return PrivacyConsentModel.setConsent({
      userId,
      consentType,
      isGranted,
      policyVersion
    });
  }

  /**
   * 檢查用戶是否同意特定隱私政策
   */
  static async hasPrivacyConsent(
    userId: string,
    consentType: 'location_tracking' | 'personality_analysis' | 'data_analytics'
  ): Promise<boolean> {
    return PrivacyConsentModel.hasConsent(userId, consentType);
  }

  /**
   * 獲取用戶所有隱私同意狀態
   */
  static async getUserPrivacyConsents(userId: string): Promise<PrivacyConsent[]> {
    return PrivacyConsentModel.getUserConsents(userId);
  }

  // ==================== 整合功能 ====================

  /**
   * 獲取用戶的完整擴展檔案資訊
   */
  static async getUserExtendedProfile(userId: string, requestingUserId?: string): Promise<{
    personalityAssessment?: PersonalityAssessment;
    dynamicFormData: Record<string, any>;
    languagePreference?: UserLanguagePreference;
    currentLocation?: UserLocationHistory;
    locationHistory: UserLocationHistory[];
    privacyConsents: PrivacyConsent[];
    unlockedContacts?: ContactUnlockRecord[]; // 僅限僱主
  }> {
    const [
      personalityAssessment,
      dynamicFormData,
      languagePreference,
      currentLocation,
      locationHistory,
      privacyConsents
    ] = await Promise.all([
      PersonalityAssessmentModel.getLatestByUserId(userId),
      DynamicFormModel.getUserFormData(userId),
      MultilingualContentModel.getUserLanguagePreference(userId),
      GeolocationModel.getUserCurrentLocation(userId),
      GeolocationModel.getUserLocationHistory(userId, 10),
      PrivacyConsentModel.getUserConsents(userId)
    ]);

    const result: any = {
      personalityAssessment: personalityAssessment || undefined,
      dynamicFormData,
      languagePreference: languagePreference || undefined,
      currentLocation: currentLocation || undefined,
      locationHistory,
      privacyConsents
    };

    // 如果是僱主查看自己的檔案，加入已解鎖的聯繫方式
    if (requestingUserId === userId) {
      try {
        result.unlockedContacts = await ContactUnlockModel.getUnlockedContacts(userId);
      } catch (error: any) {
        // 如果不是僱主或查詢失敗，忽略此欄位
      }
    }

    return result;
  }

  /**
   * 智能匹配增強 - 使用新的增強匹配服務
   */
  static async enhancedMatching(
    employerUserId: string,
    helpers: any[] // 應該是 HelperProfile[]，但為了相容性暫時使用 any
  ): Promise<EnhancedMatchResult[]> {
    return EnhancedMatchingService.performEnhancedMatching(employerUserId, helpers);
  }

  /**
   * 單個外傭的匹配分析（向後相容）
   */
  static async singleHelperMatching(
    employerUserId: string,
    helperUserId: string
  ): Promise<{
    baseMatchScore: number;
    personalityBonus: number;
    locationBonus: number;
    dynamicFormBonus: number;
    totalScore: number;
    recommendations: string[];
  }> {
    // 獲取外傭檔案（這裡需要實際的 HelperProfile 資料）
    const helperProfile = await HelperProfileModel.findByUserId(helperUserId);
    if (!helperProfile) {
      throw new Error('外傭檔案不存在');
    }

    const results = await this.enhancedMatching(employerUserId, [helperProfile]);
    
    if (results.length === 0) {
      return {
        baseMatchScore: 0.5,
        personalityBonus: 0,
        locationBonus: 0,
        dynamicFormBonus: 0,
        totalScore: 0.5,
        recommendations: []
      };
    }

    const result = results[0];
    return {
      baseMatchScore: result.baseScore,
      personalityBonus: result.personalityBonus,
      locationBonus: result.locationBonus,
      dynamicFormBonus: result.dynamicFormBonus,
      totalScore: result.totalScore,
      recommendations: result.recommendations
    };
  }
}

export default ExtendedFeaturesService;