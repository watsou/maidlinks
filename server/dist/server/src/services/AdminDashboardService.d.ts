export interface DashboardStats {
    users: {
        total: number;
        employers: number;
        helpers: number;
        verified: number;
        newThisMonth: number;
        activeThisWeek: number;
    };
    profiles: {
        totalHelperProfiles: number;
        verifiedHelpers: number;
        profileCompleteness: {
            complete: number;
            incomplete: number;
            averageCompleteness: number;
        };
    };
    subscriptions: {
        activeSubscriptions: number;
        totalRevenue: number;
        monthlyRevenue: number;
        expiringSubscriptions: number;
    };
    activity: {
        totalMessages: number;
        messagesThisWeek: number;
        totalSearches: number;
        searchesThisWeek: number;
    };
    system: {
        serverStatus: 'healthy' | 'warning' | 'error';
        databaseConnections: number;
        uptime: number;
        lastBackup?: Date;
    };
}
export interface UserListItem {
    id: string;
    phoneNumber: string;
    userType: 'employer' | 'helper';
    isVerified: boolean;
    createdAt: Date;
    lastLoginAt: Date;
    profileComplete?: boolean;
    subscriptionStatus?: 'active' | 'expired' | 'none';
}
export interface SystemHealth {
    status: 'healthy' | 'warning' | 'error';
    checks: {
        database: boolean;
        redis: boolean;
        whatsapp: boolean;
        storage: boolean;
    };
    metrics: {
        responseTime: number;
        memoryUsage: number;
        cpuUsage: number;
    };
}
export declare class AdminDashboardService {
    /**
     * 獲取儀表板統計數據
     */
    static getDashboardStats(): Promise<DashboardStats>;
    /**
     * 獲取用戶統計
     */
    private static getUserStats;
    /**
     * 獲取檔案統計
     */
    private static getProfileStats;
    /**
     * 獲取訂閱統計
     */
    private static getSubscriptionStats;
    /**
     * 獲取活動統計
     */
    private static getActivityStats;
    /**
     * 獲取系統統計
     */
    private static getSystemStats;
    /**
     * 獲取用戶列表
     */
    static getUserList(options?: {
        page?: number;
        limit?: number;
        userType?: 'employer' | 'helper';
        verified?: boolean;
        search?: string;
    }): Promise<{
        users: UserListItem[];
        total: number;
        page: number;
        totalPages: number;
    }>;
    /**
     * 獲取系統健康狀態
     */
    static getSystemHealth(): Promise<SystemHealth>;
    /**
     * 檢查資料庫健康狀態
     */
    private static checkDatabaseHealth;
    /**
     * 獲取近期活動日誌
     */
    static getRecentActivity(limit?: number): Promise<Array<{
        id: string;
        type: 'user_registration' | 'subscription_created' | 'profile_verified' | 'message_sent';
        description: string;
        userId?: string;
        timestamp: Date;
    }>>;
    /**
     * 獲取活動描述
     */
    private static getActivityDescription;
    /**
     * 獲取用戶詳細資訊
     */
    static getUserDetail(userId: string): Promise<any>;
    /**
     * 更新用戶狀態
     */
    static updateUserStatus(userId: string, action: 'verify' | 'suspend' | 'activate'): Promise<void>;
    /**
     * 獲取待審核內容列表
     */
    static getContentModerationList(options?: {
        page?: number;
        limit?: number;
        type?: 'profile' | 'document' | 'photo' | 'message';
        status?: 'pending' | 'approved' | 'rejected';
    }): Promise<{
        items: any[];
        total: number;
        page: number;
        totalPages: number;
    }>;
    /**
     * 獲取模擬內容
     */
    private static getMockContentByType;
    /**
     * 審核內容
     */
    static moderateContent(itemId: string, action: 'approve' | 'reject', reason?: string): Promise<void>;
    /**
     * 獲取客服詢問列表
     */
    static getCustomerInquiries(options?: {
        page?: number;
        limit?: number;
        status?: 'open' | 'in_progress' | 'resolved';
        priority?: 'low' | 'medium' | 'high';
    }): Promise<{
        inquiries: any[];
        total: number;
        page: number;
        totalPages: number;
    }>;
    /**
     * 回覆客服詢問
     */
    static replyToInquiry(inquiryId: string, message: string, adminId: string): Promise<void>;
    /**
     * 更新詢問狀態
     */
    static updateInquiryStatus(inquiryId: string, status: 'open' | 'in_progress' | 'resolved'): Promise<void>;
}
//# sourceMappingURL=AdminDashboardService.d.ts.map