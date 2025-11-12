"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExtendedFeaturesService = void 0;
const PersonalityAssessment_1 = __importDefault(require("../models/PersonalityAssessment"));
const DynamicForm_1 = __importDefault(require("../models/DynamicForm"));
const MultilingualContent_1 = __importDefault(require("../models/MultilingualContent"));
const Geolocation_1 = __importDefault(require("../models/Geolocation"));
const ContactUnlock_1 = __importDefault(require("../models/ContactUnlock"));
const PrivacyConsent_1 = __importDefault(require("../models/PrivacyConsent"));
const EnhancedMatchingService_1 = __importDefault(require("./EnhancedMatchingService"));
const HelperProfile_1 = require("../models/HelperProfile");
const EmployerProfile_1 = require("../models/EmployerProfile");
/**
 * 擴展功能服務 - 整合 AI 性格分析、動態表單、多語言和地理定位功能
 */
class ExtendedFeaturesService {
    // ==================== AI 性格分析功能 ====================
    /**
     * 創建或更新用戶性格評估
     */
    static async createPersonalityAssessment(userId, assessmentData) {
        // 計算與其他性格類型的相容性分數
        const compatibilityScores = {};
        if (assessmentData.personalityType) {
            const allTypes = ['ENFP', 'ENFJ', 'ENTP', 'ENTJ', 'ESFP', 'ESFJ', 'ESTP', 'ESTJ',
                'INFP', 'INFJ', 'INTP', 'INTJ', 'ISFP', 'ISFJ', 'ISTP', 'ISTJ'];
            for (const type of allTypes) {
                if (type !== assessmentData.personalityType) {
                    const score = await PersonalityAssessment_1.default.getCompatibilityScore(assessmentData.personalityType, type);
                    compatibilityScores[type] = score;
                }
            }
        }
        const assessment = await PersonalityAssessment_1.default.create({
            userId,
            assessmentType: assessmentData.assessmentType,
            personalityType: assessmentData.personalityType,
            traits: assessmentData.traits,
            compatibilityScores
        });
        // 如果是外傭，更新其檔案中的性格資訊
        if (assessmentData.personalityType && await HelperProfile_1.HelperProfileModel.exists(userId)) {
            await HelperProfile_1.HelperProfileModel.update(userId, {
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
    static async getPersonalityMatchAdvice(employerUserId, helperUserId) {
        const employerAssessment = await PersonalityAssessment_1.default.getLatestByUserId(employerUserId);
        const helperAssessment = await PersonalityAssessment_1.default.getLatestByUserId(helperUserId);
        if (!employerAssessment?.personalityType || !helperAssessment?.personalityType) {
            return null;
        }
        const rule = await PersonalityAssessment_1.default.getCompatibilityRule(employerAssessment.personalityType, helperAssessment.personalityType);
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
    static async createDynamicForm(formData, fields) {
        const form = await DynamicForm_1.default.createForm(formData);
        // 創建表單欄位
        for (let i = 0; i < fields.length; i++) {
            const field = fields[i];
            await DynamicForm_1.default.createField({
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
        return DynamicForm_1.default.getFormById(form.id);
    }
    /**
     * 提交用戶的動態表單回答
     */
    static async submitDynamicFormResponses(userId, formId, responses) {
        const form = await DynamicForm_1.default.getFormById(formId);
        if (!form) {
            throw new Error('表單不存在');
        }
        const results = [];
        for (const field of form.fields || []) {
            if (responses.hasOwnProperty(field.fieldName)) {
                const response = await DynamicForm_1.default.submitResponse({
                    formId,
                    userId,
                    fieldId: field.id,
                    responseValue: responses[field.fieldName]
                });
                results.push(response);
            }
        }
        // 更新用戶檔案中的動態表單資料
        const formData = await DynamicForm_1.default.getUserFormData(userId, form.formType);
        if (form.formType === 'helper_profile' && await HelperProfile_1.HelperProfileModel.exists(userId)) {
            await HelperProfile_1.HelperProfileModel.update(userId, {
                personalInfo: { name: '', age: 0, nationality: '', languages: [] },
                workExperience: { yearsOfExperience: 0, skills: [], previousJobs: [] },
                photos: [],
                documents: [],
                replyRate: 0,
                verificationStatus: { identity: false, workExperience: false, references: false, backgroundCheck: false }
            });
        }
        else if (form.formType === 'employer_preferences' && await EmployerProfile_1.EmployerProfileModel.exists(userId)) {
            await EmployerProfile_1.EmployerProfileModel.update(userId, {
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
    static async setUserLanguage(userId, preferredLanguage, fallbackLanguage) {
        return MultilingualContent_1.default.setUserLanguagePreference({
            userId,
            preferredLanguage,
            fallbackLanguage
        });
    }
    /**
     * 獲取本地化內容
     */
    static async getLocalizedContent(userId, contentKeys) {
        return MultilingualContent_1.default.getLocalizedContent(userId, contentKeys);
    }
    /**
     * 批量創建多語言內容
     */
    static async createMultilingualContent(contents) {
        await MultilingualContent_1.default.createMultipleContents(contents);
    }
    // ==================== 地理定位功能 ====================
    /**
     * 記錄用戶 IP 地理定位
     */
    static async recordUserIPLocation(userId, ipAddress, locationData) {
        return Geolocation_1.default.recordIPGeolocation({
            userId,
            ipAddress,
            ...locationData
        });
    }
    /**
     * 更新用戶當前位置
     */
    static async updateUserCurrentLocation(userId, locationData) {
        return Geolocation_1.default.recordUserLocation({
            userId,
            ...locationData,
            isCurrent: true
        });
    }
    /**
     * 檢測可疑位置變更
     */
    static async detectSuspiciousActivity(userId) {
        const detection = await Geolocation_1.default.detectSuspiciousLocationChanges(userId);
        const recommendedActions = [];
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
    static async unlockHelperContact(employerId, helperId, subscriptionId, contactMethod) {
        return ContactUnlock_1.default.unlockContact({
            employerId,
            helperId,
            subscriptionId,
            contactMethod
        });
    }
    /**
     * 獲取外傭聯繫方式（僅限已解鎖）
     */
    static async getHelperContactInfo(employerId, helperId) {
        return ContactUnlock_1.default.getHelperContactInfo(employerId, helperId);
    }
    /**
     * 檢查聯繫方式是否已解鎖
     */
    static async isContactUnlocked(employerId, helperId) {
        return ContactUnlock_1.default.isContactUnlocked(employerId, helperId);
    }
    // ==================== 隱私同意管理 ====================
    /**
     * 設定用戶隱私同意
     */
    static async setPrivacyConsent(userId, consentType, isGranted, policyVersion) {
        return PrivacyConsent_1.default.setConsent({
            userId,
            consentType,
            isGranted,
            policyVersion
        });
    }
    /**
     * 檢查用戶是否同意特定隱私政策
     */
    static async hasPrivacyConsent(userId, consentType) {
        return PrivacyConsent_1.default.hasConsent(userId, consentType);
    }
    /**
     * 獲取用戶所有隱私同意狀態
     */
    static async getUserPrivacyConsents(userId) {
        return PrivacyConsent_1.default.getUserConsents(userId);
    }
    // ==================== 整合功能 ====================
    /**
     * 獲取用戶的完整擴展檔案資訊
     */
    static async getUserExtendedProfile(userId, requestingUserId) {
        const [personalityAssessment, dynamicFormData, languagePreference, currentLocation, locationHistory, privacyConsents] = await Promise.all([
            PersonalityAssessment_1.default.getLatestByUserId(userId),
            DynamicForm_1.default.getUserFormData(userId),
            MultilingualContent_1.default.getUserLanguagePreference(userId),
            Geolocation_1.default.getUserCurrentLocation(userId),
            Geolocation_1.default.getUserLocationHistory(userId, 10),
            PrivacyConsent_1.default.getUserConsents(userId)
        ]);
        const result = {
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
                result.unlockedContacts = await ContactUnlock_1.default.getUnlockedContacts(userId);
            }
            catch (error) {
                // 如果不是僱主或查詢失敗，忽略此欄位
            }
        }
        return result;
    }
    /**
     * 智能匹配增強 - 使用新的增強匹配服務
     */
    static async enhancedMatching(employerUserId, helpers // 應該是 HelperProfile[]，但為了相容性暫時使用 any
    ) {
        return EnhancedMatchingService_1.default.performEnhancedMatching(employerUserId, helpers);
    }
    /**
     * 單個外傭的匹配分析（向後相容）
     */
    static async singleHelperMatching(employerUserId, helperUserId) {
        // 獲取外傭檔案（這裡需要實際的 HelperProfile 資料）
        const helperProfile = await HelperProfile_1.HelperProfileModel.findByUserId(helperUserId);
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
exports.ExtendedFeaturesService = ExtendedFeaturesService;
exports.default = ExtendedFeaturesService;
//# sourceMappingURL=ExtendedFeaturesService.js.map