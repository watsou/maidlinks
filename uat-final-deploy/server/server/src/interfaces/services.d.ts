import { User, HelperProfile, EmployerProfile, VerificationResult, AuthResult, SessionResult, SearchCriteria, SearchResult, Message, Photo, Document, OCRResult } from '@shared/types';
export interface AuthService {
    sendVerificationCode(phoneNumber: string): Promise<VerificationResult>;
    verifyCode(phoneNumber: string, code: string): Promise<AuthResult>;
    authenticateWithFacebook(accessToken: string): Promise<AuthResult>;
    refreshSession(token: string): Promise<SessionResult>;
    generateJWT(user: User): string;
    verifyJWT(token: string): Promise<User | null>;
}
export interface UserService {
    createProfile(userId: string, profileData: Partial<HelperProfile | EmployerProfile>): Promise<HelperProfile | EmployerProfile>;
    updateProfile(userId: string, updates: Partial<HelperProfile | EmployerProfile>): Promise<HelperProfile | EmployerProfile>;
    getProfile(userId: string): Promise<HelperProfile | EmployerProfile | null>;
    uploadPhotos(userId: string, photos: Express.Multer.File[]): Promise<Photo[]>;
    uploadDocument(userId: string, document: Express.Multer.File): Promise<Document>;
    verifyDocument(documentId: string): Promise<OCRResult>;
    deletePhoto(userId: string, photoId: string): Promise<boolean>;
    deleteDocument(userId: string, documentId: string): Promise<boolean>;
}
export interface SearchService {
    searchHelpers(criteria: SearchCriteria): Promise<SearchResult[]>;
    getHelperProfile(helperId: string): Promise<HelperProfile | null>;
    calculateMatchScore(employerPrefs: EmployerProfile['preferences'], helper: HelperProfile): number;
    getReplyRate(helperId: string): Promise<number>;
    getFeaturedHelpers(limit?: number): Promise<HelperProfile[]>;
}
export interface MessagingService {
    sendMessage(fromUserId: string, toUserId: string, content: string): Promise<Message>;
    getConversation(userId1: string, userId2: string, limit?: number, offset?: number): Promise<Message[]>;
    getConversations(userId: string): Promise<Array<{
        otherUser: User;
        lastMessage: Message;
        unreadCount: number;
    }>>;
    markAsRead(messageId: string): Promise<void>;
    markConversationAsRead(userId: string, otherUserId: string): Promise<void>;
    updateReplyRate(userId: string): Promise<number>;
}
export interface FileService {
    uploadFile(file: Express.Multer.File, folder: string): Promise<{
        url: string;
        filename: string;
        size: number;
    }>;
    deleteFile(filename: string): Promise<boolean>;
    resizeImage(file: Express.Multer.File, maxWidth: number, maxHeight: number): Promise<Buffer>;
    processDocument(file: Express.Multer.File): Promise<OCRResult>;
}
export interface NotificationService {
    sendWhatsAppVerification(phoneNumber: string, code: string): Promise<boolean>;
    sendWhatsAppMessage(phoneNumber: string, message: string): Promise<boolean>;
    sendPushNotification(userId: string, title: string, body: string): Promise<boolean>;
}
export interface CacheService {
    get<T>(key: string): Promise<T | null>;
    set(key: string, value: any, ttl?: number): Promise<boolean>;
    delete(key: string): Promise<boolean>;
    exists(key: string): Promise<boolean>;
    increment(key: string, value?: number): Promise<number>;
}
//# sourceMappingURL=services.d.ts.map