// 共享類型定義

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

// API 回應類型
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

// 常數定義
export const USER_TYPES = {
  EMPLOYER: 'employer' as const,
  HELPER: 'helper' as const,
};

export const VERIFICATION_CODE_EXPIRY = 5 * 60 * 1000; // 5 分鐘
export const JWT_EXPIRY = '1h';
export const REFRESH_TOKEN_EXPIRY = '7d';

// 統一的平台語言配置
export const PLATFORM_LANGUAGES = {
  'zh-TW': { name: 'Traditional Chinese', native: '繁體中文', default: true },
  'en-US': { name: 'English (US)', native: 'English', default: false },
  'id-ID': { name: 'Indonesian', native: 'Bahasa Indonesia', default: false },
  'th-TH': { name: 'Thai', native: 'ไทย', default: false },
  'vi-VN': { name: 'Vietnamese', native: 'Tiếng Việt', default: false },
  'my-MM': { name: 'Myanmar', native: 'မြန်မာ', default: false }
} as const;

export const SUPPORTED_LANGUAGES = Object.keys(PLATFORM_LANGUAGES) as (keyof typeof PLATFORM_LANGUAGES)[];

export const HELPER_SKILLS = [
  'cooking', 'cleaning', 'childcare', 'eldercare', 
  'pet_care', 'gardening', 'laundry', 'ironing'
] as const;

export const NATIONALITIES = [
  'Philippines', 'Indonesia', 'Myanmar', 'Thailand', 
  'Vietnam', 'Sri Lanka', 'India', 'Bangladesh'
] as const;

// 新增的擴展功能類型定義

// AI 性格分析相關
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

// 動態表單系統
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

// 多語言內容管理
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

// IP 地理定位和位置記錄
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

// 擴展現有的 HelperProfile 和 EmployerProfile 介面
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

// 新增常數
export const PERSONALITY_TYPES = [
  'ENFP', 'ENFJ', 'ENTP', 'ENTJ',
  'ESFP', 'ESFJ', 'ESTP', 'ESTJ',
  'INFP', 'INFJ', 'INTP', 'INTJ',
  'ISFP', 'ISFJ', 'ISTP', 'ISTJ'
] as const;

export const FORM_FIELD_TYPES = [
  'text', 'number', 'select', 'multiselect', 
  'checkbox', 'radio', 'textarea', 'date', 'file'
] as const;

export const CONTENT_TYPES = [
  'label', 'option', 'message', 'description', 'help_text'
] as const;

export const LOCATION_TYPES = [
  'ip_based', 'gps', 'manual', 'inferred'
] as const;

export const ACCURACY_LEVELS = [
  'country', 'region', 'city', 'precise'
] as const;

// 付費解鎖機制
export interface ContactUnlockRecord {
  id: string;
  employerId: string;
  helperId: string;
  subscriptionId: string;
  unlockedAt: Date;
  contactMethod: 'phone' | 'email' | 'whatsapp';
  isActive: boolean;
}

// 分層匹配策略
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

// 隱私同意管理
export interface PrivacyConsent {
  userId: string;
  consentType: 'location_tracking' | 'personality_analysis' | 'data_analytics';
  isGranted: boolean;
  grantedAt?: Date;
  revokedAt?: Date;
  version: string; // 隱私政策版本
}

// 混合檔案結構
export interface HybridProfile {
  coreFields: HelperProfile; // 固定核心欄位
  dynamicFields: Record<string, any>; // 動態表單資料
  extendedFields: {
    personalityType?: string;
    personalityTraits?: Record<string, number>;
    preferredWorkLocations?: string[];
  };
}