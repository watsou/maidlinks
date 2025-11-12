export interface User {
    id: string;
    phoneNumber: string;
    userType: 'employer' | 'helper';
    facebookId?: string;
    email?: string;
    createdAt: Date;
    lastLoginAt: Date;
    isVerified: boolean;
}
export interface HelperProfile {
    userId: string;
    personalInfo: {
        name: string;
        age: number;
        nationality: string;
        languages: string[];
    };
    workExperience: {
        yearsOfExperience: number;
        skills: string[];
        previousJobs: JobHistory[];
    };
    photos: Photo[];
    documents: Document[];
    replyRate: number;
    verificationStatus: VerificationStatus;
}
export interface EmployerProfile {
    userId: string;
    preferences: {
        helperNationality?: string[];
        requiredSkills: string[];
        experienceLevel: 'beginner' | 'intermediate' | 'experienced';
        languages: string[];
    };
    contactHistory: ContactRecord[];
}
export interface JobHistory {
    id: string;
    employer: string;
    position: string;
    duration: string;
    responsibilities: string[];
    startDate: Date;
    endDate?: Date;
}
export interface Photo {
    id: string;
    url: string;
    filename: string;
    originalName: string;
    size: number;
    uploadedAt: Date;
    isProfilePhoto: boolean;
}
export interface Document {
    id: string;
    type: 'passport' | 'id_card' | 'work_permit' | 'certificate';
    url: string;
    filename: string;
    originalName: string;
    size: number;
    ocrData?: OCRResult;
    verificationStatus: 'pending' | 'verified' | 'rejected';
    uploadedAt: Date;
}
export interface UploadedFile {
    id: string;
    originalName: string;
    filename: string;
    path: string;
    size: number;
    mimetype: string;
    url: string;
}
export interface OCRResult {
    extractedText: string;
    confidence: number;
    detectedFields: {
        name?: string;
        idNumber?: string;
        expiryDate?: string;
        issueDate?: string;
    };
}
export interface ContactRecord {
    helperId: string;
    contactedAt: Date;
    status: 'contacted' | 'replied' | 'hired' | 'declined';
}
export interface VerificationStatus {
    identity: boolean;
    workExperience: boolean;
    references: boolean;
    backgroundCheck: boolean;
}
export interface Message {
    id: string;
    fromUserId: string;
    toUserId: string;
    content: string;
    sentAt: Date;
    readAt?: Date;
    messageType: 'text' | 'image' | 'document';
    conversationId?: string;
    isContentMasked?: boolean;
    maskedContent?: string | null;
    containsNumbers?: boolean;
}
export interface MessageLimitStatus {
    canSend: boolean;
    messageCount: number;
    hasSubscription: boolean;
    reason: string;
}
export interface ConversationStatus {
    messageCount: number;
    hasSubscription: boolean;
    canSendMore: boolean;
    remainingMessages: number;
}
export interface SearchCriteria {
    name?: string;
    nationality?: string[];
    ageRange?: {
        min: number;
        max: number;
    };
    experienceLevel?: 'beginner' | 'intermediate' | 'experienced';
    skills?: string[];
    languages?: string[];
    minReplyRate?: number;
}
export interface SearchResult {
    helper: HelperProfile;
    matchScore: number;
    distance?: number;
}
export interface ApiResponse<T = any> {
    success: boolean;
    data?: T;
    message?: string;
    error?: string;
}
export interface VerificationResult {
    success: boolean;
    message: string;
    codeId?: string;
}
export interface AuthResult {
    success: boolean;
    user?: User;
    token?: string;
    refreshToken?: string;
    message?: string;
}
export interface SessionResult {
    success: boolean;
    token?: string;
    user?: User;
}
export declare const USER_TYPES: {
    EMPLOYER: "employer";
    HELPER: "helper";
};
export declare const VERIFICATION_CODE_EXPIRY: number;
export declare const JWT_EXPIRY = "1h";
export declare const REFRESH_TOKEN_EXPIRY = "7d";
export declare const PLATFORM_LANGUAGES: {
    readonly 'zh-TW': {
        readonly name: "Traditional Chinese";
        readonly native: "繁體中文";
        readonly default: true;
    };
    readonly 'en-US': {
        readonly name: "English (US)";
        readonly native: "English";
        readonly default: false;
    };
    readonly 'id-ID': {
        readonly name: "Indonesian";
        readonly native: "Bahasa Indonesia";
        readonly default: false;
    };
    readonly 'th-TH': {
        readonly name: "Thai";
        readonly native: "ไทย";
        readonly default: false;
    };
    readonly 'vi-VN': {
        readonly name: "Vietnamese";
        readonly native: "Tiếng Việt";
        readonly default: false;
    };
    readonly 'my-MM': {
        readonly name: "Myanmar";
        readonly native: "မြန်မာ";
        readonly default: false;
    };
};
export declare const SUPPORTED_LANGUAGES: (keyof typeof PLATFORM_LANGUAGES)[];
export declare const HELPER_SKILLS: readonly ["cooking", "cleaning", "childcare", "eldercare", "pet_care", "gardening", "laundry", "ironing"];
export declare const NATIONALITIES: readonly ["Philippines", "Indonesia", "Myanmar", "Thailand", "Vietnam", "Sri Lanka", "India", "Bangladesh"];
export interface PersonalityAssessment {
    id: string;
    userId: string;
    assessmentType: 'mbti' | 'big5' | 'custom';
    personalityType?: string;
    traits: Record<string, number>;
    compatibilityScores: Record<string, number>;
    assessmentDate: Date;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}
export interface PersonalityCompatibilityRule {
    id: string;
    personalityType1: string;
    personalityType2: string;
    compatibilityScore: number;
    compatibilityDescription: string;
    workingTips: string;
    createdAt: Date;
}
export interface DynamicForm {
    id: string;
    formName: string;
    formType: 'helper_profile' | 'employer_preferences' | 'custom';
    targetUserType: 'employer' | 'helper' | 'both';
    isActive: boolean;
    version: number;
    createdBy?: string;
    createdAt: Date;
    updatedAt: Date;
    fields?: DynamicFormField[];
}
export interface DynamicFormField {
    id: string;
    formId: string;
    fieldName: string;
    fieldType: 'text' | 'number' | 'select' | 'multiselect' | 'checkbox' | 'radio' | 'textarea' | 'date' | 'file';
    fieldLabel: Record<string, string>;
    fieldOptions?: Record<string, any>;
    validationRules: Record<string, any>;
    isRequired: boolean;
    displayOrder: number;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}
export interface DynamicFormResponse {
    id: string;
    formId: string;
    userId: string;
    fieldId: string;
    responseValue: any;
    submittedAt: Date;
}
export interface SupportedLanguage {
    id: string;
    languageCode: string;
    languageName: string;
    nativeName: string;
    isDefault: boolean;
    isActive: boolean;
    createdAt: Date;
}
export interface MultilingualContent {
    id: string;
    contentKey: string;
    contentType: 'label' | 'option' | 'message' | 'description' | 'help_text';
    languageCode: string;
    contentValue: string;
    contextInfo?: Record<string, any>;
    createdAt: Date;
    updatedAt: Date;
}
export interface UserLanguagePreference {
    userId: string;
    preferredLanguage: string;
    fallbackLanguage?: string;
    updatedAt: Date;
}
export interface IPGeolocationRecord {
    id: string;
    userId?: string;
    ipAddress: string;
    countryCode?: string;
    countryName?: string;
    region?: string;
    city?: string;
    latitude?: number;
    longitude?: number;
    timezone?: string;
    isp?: string;
    accuracyRadius?: number;
    isVpn: boolean;
    isProxy: boolean;
    recordedAt: Date;
}
export interface UserLocationHistory {
    id: string;
    userId: string;
    locationType: 'ip_based' | 'gps' | 'manual' | 'inferred';
    countryCode?: string;
    region?: string;
    city?: string;
    latitude?: number;
    longitude?: number;
    accuracyLevel: 'country' | 'region' | 'city' | 'precise';
    confidenceScore: number;
    sourceInfo?: Record<string, any>;
    recordedAt: Date;
    isCurrent: boolean;
}
export interface ExtendedHelperProfile extends HelperProfile {
    personalityType?: string;
    personalityTraits?: Record<string, number>;
    dynamicFormData?: Record<string, any>;
    preferredWorkLocations?: string[];
}
export interface ExtendedEmployerProfile extends EmployerProfile {
    personalityPreferences?: Record<string, any>;
    locationRequirements?: Record<string, any>;
    dynamicFormData?: Record<string, any>;
}
export declare const PERSONALITY_TYPES: readonly ["ENFP", "ENFJ", "ENTP", "ENTJ", "ESFP", "ESFJ", "ESTP", "ESTJ", "INFP", "INFJ", "INTP", "INTJ", "ISFP", "ISFJ", "ISTP", "ISTJ"];
export declare const FORM_FIELD_TYPES: readonly ["text", "number", "select", "multiselect", "checkbox", "radio", "textarea", "date", "file"];
export declare const CONTENT_TYPES: readonly ["label", "option", "message", "description", "help_text"];
export declare const LOCATION_TYPES: readonly ["ip_based", "gps", "manual", "inferred"];
export declare const ACCURACY_LEVELS: readonly ["country", "region", "city", "precise"];
export interface ContactUnlockRecord {
    id: string;
    employerId: string;
    helperId: string;
    subscriptionId: string;
    unlockedAt: Date;
    contactMethod: 'phone' | 'email' | 'whatsapp';
    isActive: boolean;
}
export interface MatchingStrategy {
    basic: (employer: EmployerProfile, helper: HelperProfile) => number;
    withPersonality?: (employer: ExtendedEmployerProfile, helper: ExtendedHelperProfile) => number;
    withLocation?: (employer: ExtendedEmployerProfile, helper: ExtendedHelperProfile) => number;
    withDynamicForm?: (employer: ExtendedEmployerProfile, helper: ExtendedHelperProfile) => number;
}
export interface EnhancedMatchResult {
    helper: ExtendedHelperProfile;
    baseScore: number;
    personalityBonus: number;
    locationBonus: number;
    dynamicFormBonus: number;
    totalScore: number;
    recommendations: string[];
}
export interface PrivacyConsent {
    userId: string;
    consentType: 'location_tracking' | 'personality_analysis' | 'data_analytics';
    isGranted: boolean;
    grantedAt?: Date;
    revokedAt?: Date;
    version: string;
}
export interface HybridProfile {
    coreFields: HelperProfile;
    dynamicFields: Record<string, any>;
    extendedFields: {
        personalityType?: string;
        personalityTraits?: Record<string, number>;
        preferredWorkLocations?: string[];
    };
}
//# sourceMappingURL=index.d.ts.map