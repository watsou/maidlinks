// 共享類型定義
export interface User {
  id: string;
  phoneNumber: string;
  userType: 'employer' | 'helper';
  facebookId?: string;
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

// 前端特定類型
export interface AppState {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}

export interface AuthContextType {
  user: User | null;
  login: (phoneNumber: string, code: string) => Promise<boolean>;
  loginWithFacebook: (accessToken: string) => Promise<boolean>;
  logout: () => void;
  sendVerificationCode: (phoneNumber: string) => Promise<boolean>;
  isLoading: boolean;
  error: string | null;
}

export interface FormErrors {
  [key: string]: string;
}

export interface VerificationCodeState {
  code: string;
  timeLeft: number;
  canResend: boolean;
  isVerifying: boolean;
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

export interface PhotoUploadState {
  files: File[];
  previews: string[];
  uploading: boolean;
  progress: number;
}

export interface SearchFilters extends SearchCriteria {
  sortBy?: 'relevance' | 'experience' | 'replyRate' | 'recent';
  page?: number;
  limit?: number;
}

// 常數定義
export const USER_TYPES = {
  EMPLOYER: 'employer' as const,
  HELPER: 'helper' as const,
};

export const VERIFICATION_CODE_EXPIRY = 5 * 60 * 1000; // 5 分鐘
export const JWT_EXPIRY = '1h';
export const REFRESH_TOKEN_EXPIRY = '7d';

export const SUPPORTED_LANGUAGES = [
  'zh-TW', 'zh-CN', 'en', 'id', 'th', 'vi', 'my', 'tl'
] as const;

export const HELPER_SKILLS = [
  'cooking', 'cleaning', 'childcare', 'eldercare', 
  'pet_care', 'gardening', 'laundry', 'ironing'
] as const;

export const NATIONALITIES = [
  'Philippines', 'Indonesia', 'Myanmar', 'Thailand', 
  'Vietnam', 'Sri Lanka', 'India', 'Bangladesh'
] as const;

// 訂閱相關類型
export interface SubscriptionPlan {
  id: string;
  name: string;
  duration: number; // 天數
  price: number; // 價格（分為單位）
  currency: string;
  features: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserSubscription {
  id: string;
  userId: string;
  planId: string;
  status: 'active' | 'expired' | 'cancelled' | 'pending';
  startDate: Date;
  endDate: Date;
  paymentId?: string;
  paymentMethod?: string;
  autoRenew: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Payment {
  id: string;
  userId: string;
  subscriptionId: string;
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  paymentMethod: string;
  paymentGateway: string;
  gatewayTransactionId?: string;
  gatewayResponse?: any;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaymentSession {
  sessionId: string;
  paymentUrl?: string;
  qrCode?: string;
  expiresAt: Date;
  instructions?: string;
}