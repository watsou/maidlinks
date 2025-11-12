HI# Design Document

## Overview

外傭中介平台是一個基於 Web 的應用程式，提供無密碼身份驗證系統，使用 WhatsApp API 進行驗證碼發送。平台支援僱主和外傭兩種用戶類型，提供檔案管理、搜尋匹配和即時通訊功能。

## Architecture

### System Architecture

```mermaid
graph TB
    subgraph "Frontend Layer"
        A[Web Application]
        B[Mobile Responsive UI]
    end
    
    subgraph "API Gateway"
        C[Authentication Service]
        D[User Management Service]
        E[Search Service]
        F[Messaging Service]
    end
    
    subgraph "External Services"
        G[WhatsApp Business API]
        H[Facebook OAuth]
        I[OCR Service]
        J[Image Processing Service]
    end
    
    subgraph "Data Layer"
        K[User Database]
        L[Profile Database]
        M[Message Database]
        N[File Storage]
    end
    
    A --> C
    A --> D
    A --> E
    A --> F
    
    C --> G
    C --> H
    D --> I
    D --> J
    
    C --> K
    D --> L
    F --> M
    D --> N
```

### Technology Stack

- **Frontend**: React.js with TypeScript, Tailwind CSS
- **Backend**: Node.js with Express.js
- **Database**: PostgreSQL for structured data, Redis for session management and caching
- **File Storage**: AWS S3 or similar cloud storage
- **Authentication**: JWT tokens with WhatsApp verification (E.164 format)
- **External APIs**: 
  - WhatsApp Business API (驗證碼發送)
  - Facebook Graph API (OAuth 2.0)
  - Google Vision API (OCR 文件識別)
  - IP Geolocation API (地理定位)
- **Payment Integration**: Stripe or similar payment gateway
- **Internationalization**: i18next for 7 language support
- **AI/ML**: MBTI personality assessment and matching algorithms
- **Monitoring**: Winston logger, performance monitoring tools

## Components and Interfaces

### 1. Authentication Service

**Purpose**: 處理用戶註冊、登入和驗證碼管理

**Key Methods**:
```typescript
interface AuthService {
  sendVerificationCode(phoneNumber: string): Promise<VerificationResult>
  verifyCode(phoneNumber: string, code: string): Promise<AuthResult>
  authenticateWithFacebook(accessToken: string): Promise<AuthResult>
  refreshSession(token: string): Promise<SessionResult>
}
```

### 2. Enhanced Matching Service

**Purpose**: 提供分層智能匹配算法

**Key Methods**:
```typescript
interface EnhancedMatchingService {
  performEnhancedMatching(employerId: string, helpers: HelperProfile[]): Promise<EnhancedMatchResult[]>
  basicMatching(employer: EmployerProfile, helper: HelperProfile): number
  personalityMatching(employer: ExtendedEmployerProfile, helper: ExtendedHelperProfile): number
  locationMatching(employer: ExtendedEmployerProfile, helper: ExtendedHelperProfile): number
  dynamicFormMatching(employer: ExtendedEmployerProfile, helper: ExtendedHelperProfile): number
}
```

### 3. Contact Unlock Service

**Purpose**: 管理付費解鎖聯繫方式功能

**Key Methods**:
```typescript
interface ContactUnlockService {
  unlockContact(employerId: string, helperId: string, subscriptionId: string): Promise<ContactUnlockRecord>
  isContactUnlocked(employerId: string, helperId: string): Promise<boolean>
  getHelperContactInfo(employerId: string, helperId: string): Promise<ContactInfo>
  getUnlockedContacts(employerId: string): Promise<ContactUnlockRecord[]>
}
```

### 4. Privacy Consent Service

**Purpose**: 管理用戶隱私同意和資料使用權限

**Key Methods**:
```typescript
interface PrivacyConsentService {
  setConsent(userId: string, consentType: ConsentType, isGranted: boolean): Promise<PrivacyConsent>
  hasConsent(userId: string, consentType: ConsentType): Promise<boolean>
  getUserConsents(userId: string): Promise<PrivacyConsent[]>
  revokeAllConsents(userId: string): Promise<number>
}
```

### 5. Admin Dashboard Service

**Purpose**: 提供後台管理和營運監控功能

**Key Methods**:
```typescript
interface AdminDashboardService {
  getOperationalMetrics(): Promise<OperationalMetrics> // 用戶數、訂閱數、訊息量等
  searchUsers(criteria: UserSearchCriteria): Promise<User[]>
  verifyDocument(documentId: string, status: 'approved' | 'rejected'): Promise<void>
  generateReport(reportType: string, format: 'csv' | 'pdf'): Promise<Buffer>
  updateSystemSettings(settings: SystemSettings): Promise<void>
  manageSensitiveWords(words: string[]): Promise<void>
  manageMultilingualContent(content: MultilingualContent): Promise<void>
}
```

**Admin Features**:
- 營運儀表板和關鍵指標監控
- 用戶列表搜尋和篩選
- 外傭資料審核和認證管理
- 報表生成和數據匯出（CSV、PDF）
- 系統參數設定
- 敏感詞列表管理
- 內容審核規則設定
- 多語言內容管理

**WhatsApp Integration**:
- 使用 WhatsApp Business API 發送驗證碼
- 驗證碼格式：6 位數字
- 有效期：5 分鐘
- 重發限制：每個電話號碼每分鐘最多發送 1 次
- 電話號碼格式：符合國際標準 E.164 格式

### 2. User Management Service

**Purpose**: 管理用戶檔案、照片上傳和文件驗證

**Key Methods**:
```typescript
interface UserService {
  createProfile(userId: string, profileData: ProfileData): Promise<Profile>
  updateProfile(userId: string, updates: Partial<ProfileData>): Promise<Profile>
  uploadPhotos(userId: string, photos: File[]): Promise<PhotoResult[]>
  uploadDocument(userId: string, document: File): Promise<DocumentResult>
  verifyDocument(documentId: string): Promise<VerificationResult>
  setOpenToWork(userId: string, isOpen: boolean): Promise<void> // 設定 Open to Work 狀態
  getOpenToWorkStatus(userId: string): Promise<boolean> // 獲取 Open to Work 狀態
}
```

**Photo Processing**:
- 支援格式：JPEG, PNG, WebP
- 自動調整尺寸：最大 1920x1080 像素
- 檔案大小限制：每張照片不可大於 5MB
- 壓縮優化：保持品質的同時減少檔案大小
- 多張上傳：最多 5 張照片

**OCR Document Verification**:
- 支援文件類型：身份證、護照、工作證明
- 使用 Google Vision API 進行文字識別
- 自動驗證關鍵資訊：姓名、身份證號、有效期

### 3. Search and Matching Service

**Purpose**: 提供僱主搜尋外傭的功能

**Key Methods**:
```typescript
interface SearchService {
  searchHelpers(criteria: SearchCriteria): Promise<SearchResult[]>
  getHelperProfile(helperId: string): Promise<HelperProfile>
  calculateMatchScore(employerPrefs: Preferences, helper: HelperProfile): number
  getReplyRate(helperId: string): Promise<number>
  filterOpenToWorkHelpers(helpers: HelperProfile[]): HelperProfile[] // 過濾僅顯示 Open to Work 的外傭
}
```

**Search Criteria**:
- 基本篩選：姓名、國籍、年齡範圍
- 經驗篩選：經驗等級、技能類型
- 語言能力：7 種支援語言
- 工作狀態：僅顯示 Open to Work 的外傭

**Matching Algorithm**:
- 基礎匹配：技能匹配 40%、經驗 30%、語言 20%、回覆率 10%
- AI 性格匹配：MBTI 相容性分析（可選）
- 地理位置匹配：基於 IP 地理定位資料
- 動態表單匹配：自訂欄位的匹配度計算
- 認證狀態加分：已驗證用戶優先顯示
- 活躍度考量：最近登入時間影響排序
- Match_Score 範圍：0-100 分

### 4. Messaging Service

**Purpose**: 平台內即時通訊功能

**Key Methods**:
```typescript
interface MessagingService {
  sendMessage(fromUserId: string, toUserId: string, content: string): Promise<Message>
  getConversation(userId1: string, userId2: string): Promise<Message[]>
  markAsRead(messageId: string): Promise<void>
  updateReplyRate(userId: string): Promise<number>
  detectContactInfo(content: string): boolean // 檢測電話號碼、電子郵件、Facebook 帳號等聯繫方式
  filterSensitiveContent(content: string): string // 過濾敏感詞和聯繫方式
  checkMessageLimit(employerId: string, helperId: string): Promise<MessageLimitStatus> // 檢查訊息限制
  containsNumbers(content: string): boolean // 檢測訊息是否包含數字（阿拉伯、中文、英文、羅馬數字）
  maskMessageContent(content: string): string // 屏蔽訊息內容供未訂閱用戶查看
  containsProfanity(content: string): boolean // 檢測粗言穢語、淫褻或不雅用語（多語言）
  detectFacebookAccount(content: string): boolean // 檢測 Facebook 帳號資訊
}

interface MessageLimitStatus {
  hasSubscription: boolean
  messagesSent: number
  maxMessages: number
  canSendMore: boolean
}
```

**Subscription-Based Messaging Rules**:
- **未訂閱僱主限制**:
  - 每個對話最多發送 3 次訊息
  - 訊息內容不可包含任何形式的數字（0-9、中文數字、羅馬數字等）
  - 達到限制後顯示訂閱引導提示
  - 可接收外傭回覆，但內容被屏蔽並顯示「訂閱以查看完整訊息」
- **已訂閱僱主權益**:
  - 無限次發送訊息
  - 訊息內容無數字限制
  - 可查看外傭回覆的完整內容
- **外傭用戶**:
  - 可自由回覆所有僱主訊息
  - 無訊息數量和內容限制

**Content Moderation**:
- 自動檢測並阻擋電話號碼（各種格式）
- 自動檢測並阻擋電子郵件地址
- 自動檢測並阻擋 Facebook 帳號（facebook.com/xxx, fb.me/xxx, @username 等格式）
- 檢測未訂閱僱主訊息中的數字內容（阿拉伯數字 0-9、中文數字、英文數字 one/two/three 等、羅馬數字）
- 多語言粗言穢語過濾（支援繁中、英文、印尼文、菲律賓文、泰文、越南文、緬甸文）
- 淫褻或不雅用語檢測和阻擋
- 敏感詞過濾和內容審核
- 違規訊息舉報機制

## Data Models

### User Model
```typescript
interface User {
  id: string
  phoneNumber: string // E.164 格式的國際電話號碼
  userType: 'employer' | 'helper'
  facebookId?: string
  createdAt: Date
  lastLoginAt: Date
  isVerified: boolean
  preferredLanguage: string // 7 種語言之一：繁中、英文、印尼文、菲律賓文、泰文、越南文、緬甸文
}
```

### Helper Profile Model
```typescript
interface HelperProfile {
  userId: string
  personalInfo: {
    name: string
    age: number
    nationality: string
    languages: string[]
  }
  workExperience: {
    yearsOfExperience: number
    skills: string[]
    previousJobs: JobHistory[]
  }
  photos: Photo[] // 最多 5 張，每張最大 5MB，自動調整至最大 1920x1080 像素
  documents: Document[]
  replyRate: number // 百分比表示，影響搜尋排序
  verificationStatus: VerificationStatus
  profileCompleteness: number // 檔案完整度百分比
  matchScore?: number // 0-100 分的匹配分數
  isOpenToWork: boolean // 是否開放工作機會，決定檔案是否對僱主可見
}
```

### Employer Profile Model
```typescript
interface EmployerProfile {
  userId: string
  preferences: {
    helperNationality?: string[]
    requiredSkills: string[]
    experienceLevel: 'beginner' | 'intermediate' | 'experienced'
    languages: string[]
    minimumReplyRate?: number // 最低回覆率要求
  }
  contactHistory: ContactRecord[]
  subscription?: {
    planType: '2weeks' | '1month' | '2months'
    startDate: Date
    endDate: Date
    isActive: boolean
  }
  unlockedContacts: string[] // 已解鎖的外傭 ID 列表
}
```

### Subscription Model
```typescript
interface Subscription {
  id: string
  employerId: string
  planType: '2weeks' | '1month' | '2months'
  startDate: Date
  endDate: Date
  isActive: boolean
  paymentStatus: 'pending' | 'completed' | 'failed'
  amount: number
  currency: string
}
```

### Contact Unlock Record Model
```typescript
interface ContactUnlockRecord {
  id: string
  employerId: string
  helperId: string
  subscriptionId: string
  unlockedAt: Date
  contactInfo: {
    phoneNumber: string
    email: string
  }
}
```

### Verification Status Model
```typescript
interface VerificationStatus {
  identityVerified: boolean
  workExperienceVerified: boolean
  referenceLetterVerified: boolean
  backgroundCheckVerified: boolean
  overallStatus: 'unverified' | 'partial' | 'verified'
}
```

### MBTI Assessment Model
```typescript
interface MBTIAssessment {
  userId: string
  personalityType: string // 16 種 MBTI 類型之一
  traits: {
    extroversion: number // 0-100
    sensing: number
    thinking: number
    judging: number
  }
  completedAt: Date
  compatibilityScores?: Map<string, number> // 與其他用戶的相容性分數
}
```

### Dynamic Form Model
```typescript
interface DynamicForm {
  id: string
  fieldName: string
  fieldType: 'dropdown' | 'multiselect' | 'text' | 'number' | 'date' | 'file'
  labels: Map<string, string> // 多語言標籤
  options?: Map<string, string>[] // 選項值（如適用）
  isRequired: boolean
  displayOrder: number
  isActive: boolean
}
```

### Geolocation Data Model
```typescript
interface GeolocationData {
  userId: string
  ipAddress: string
  country: string
  city: string
  coordinates?: {
    latitude: number
    longitude: number
  }
  accuracy?: number
  recordedAt: Date
  isAnomalous: boolean // 位置異常標記
}
```

### Message Model
```typescript
interface Message {
  id: string
  conversationId: string
  fromUserId: string
  toUserId: string
  content: string
  isContentMasked: boolean // 內容是否被屏蔽（針對未訂閱僱主）
  maskedContent?: string // 屏蔽後的內容
  containsNumbers: boolean // 是否包含數字
  sentAt: Date
  readAt?: Date
  status: 'sent' | 'delivered' | 'read'
}
```

### Conversation Model
```typescript
interface Conversation {
  id: string
  employerId: string
  helperId: string
  employerMessageCount: number // 僱主已發送的訊息數量
  employerHasSubscription: boolean // 僱主是否有有效訂閱
  lastMessageAt: Date
  createdAt: Date
}
```

## Error Handling

### Authentication Errors
- **Invalid Phone Number**: 返回格式錯誤訊息
- **Verification Code Expired**: 提供重新發送選項
- **Rate Limiting**: 顯示等待時間
- **Facebook Auth Failed**: 提供替代登入方式

### File Upload Errors
- **File Size Too Large**: 自動壓縮或提示用戶
- **Invalid Format**: 顯示支援的格式列表
- **OCR Processing Failed**: 允許手動輸入資訊
- **Storage Quota Exceeded**: 提示刪除舊檔案

### Search and Messaging Errors
- **No Results Found**: 建議調整搜尋條件
- **Message Delivery Failed**: 重試機制
- **Profile Access Denied**: 權限檢查
- **Message Limit Reached**: 顯示已達 3 次訊息限制，引導訂閱
- **Numbers Detected in Message**: 提示未訂閱用戶不可發送包含數字的訊息（阿拉伯、中文、英文、羅馬數字）
- **Subscription Required**: 提示需要訂閱才能查看完整訊息內容
- **Profanity Detected**: 提示訊息包含不當用語，無法發送
- **Contact Info Blocked**: 提示訊息包含聯繫方式（電話、電郵、Facebook），已被阻擋

## Testing Strategy

### Unit Testing
- Authentication service 驗證碼生成和驗證邏輯
- Search algorithm 匹配分數計算
- OCR service 文件處理功能
- Message service 通訊邏輯

### Integration Testing
- WhatsApp API 整合測試
- Facebook OAuth 流程測試
- 檔案上傳和處理流程
- 端到端用戶註冊和登入流程

### Performance Testing
- 大量用戶同時搜尋的效能
- 圖片上傳和處理速度
- 資料庫查詢優化
- API 回應時間監控

### Security Testing
- 驗證碼安全性測試
- 用戶資料隱私保護
- 檔案上傳安全掃描
- SQL 注入和 XSS 防護

## Security Considerations

### Data Protection
- 所有敏感資料加密儲存
- HTTPS 強制使用
- 用戶照片和文件存取權限控制
- 定期資料備份和災難恢復

### Authentication Security
- JWT token 短期有效期（1小時）
- Refresh token 機制
- 驗證碼防暴力破解
- 異常登入行為監控

### Privacy Compliance
- GDPR 合規性考量
- 用戶資料刪除權利
- 資料使用透明度
- 第三方服務資料共享政策