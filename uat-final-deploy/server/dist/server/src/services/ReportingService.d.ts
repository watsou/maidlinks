export interface ReportFilter {
    startDate?: Date;
    endDate?: Date;
    userType?: 'employer' | 'helper';
    status?: string;
    nationality?: string;
    subscriptionPlan?: string;
}
export interface UserReport {
    totalUsers: number;
    newUsers: number;
    activeUsers: number;
    verifiedUsers: number;
    usersByType: {
        employers: number;
        helpers: number;
    };
    usersByNationality: Array<{
        nationality: string;
        count: number;
    }>;
    registrationTrend: Array<{
        date: string;
        count: number;
    }>;
}
export interface SubscriptionReport {
    totalSubscriptions: number;
    activeSubscriptions: number;
    expiredSubscriptions: number;
    totalRevenue: number;
    averageRevenue: number;
    subscriptionsByPlan: Array<{
        planType: string;
        count: number;
        revenue: number;
    }>;
    revenueTrend: Array<{
        date: string;
        revenue: number;
        subscriptions: number;
    }>;
    churnRate: number;
}
export interface ActivityReport {
    totalMessages: number;
    totalSearches: number;
    totalProfileViews: number;
    totalContactUnlocks: number;
    averageReplyRate: number;
    activityTrend: Array<{
        date: string;
        messages: number;
        searches: number;
        profileViews: number;
    }>;
    topActiveUsers: Array<{
        userId: string;
        userName: string;
        messageCount: number;
        searchCount: number;
    }>;
}
export interface ProfileReport {
    totalProfiles: number;
    verifiedProfiles: number;
    averageCompleteness: number;
    profilesByNationality: Array<{
        nationality: string;
        count: number;
    }>;
    profilesByExperience: Array<{
        experienceLevel: string;
        count: number;
    }>;
    verificationTrend: Array<{
        date: string;
        verified: number;
        pending: number;
    }>;
}
export interface SystemReport {
    uptime: number;
    totalApiCalls: number;
    averageResponseTime: number;
    errorRate: number;
    databaseSize: number;
    storageUsage: number;
    performanceMetrics: Array<{
        date: string;
        responseTime: number;
        errorCount: number;
        apiCalls: number;
    }>;
}
export interface ExportOptions {
    format: 'csv' | 'json' | 'pdf';
    reportType: 'users' | 'subscriptions' | 'activity' | 'profiles' | 'system' | 'comprehensive';
    filters?: ReportFilter;
    includeCharts?: boolean;
}
export declare class ReportingService {
    /**
     * 生成用戶報表
     */
    static generateUserReport(filters?: ReportFilter): Promise<UserReport>;
    /**
     * 生成訂閱報表
     */
    static generateSubscriptionReport(filters?: ReportFilter): Promise<SubscriptionReport>;
    /**
     * 生成活動報表
     */
    static generateActivityReport(filters?: ReportFilter): Promise<ActivityReport>;
    /**
     * 生成檔案報表
     */
    static generateProfileReport(filters?: ReportFilter): Promise<ProfileReport>;
    /**
     * 生成系統報表
     */
    static generateSystemReport(): Promise<SystemReport>;
    /**
     * 匯出報表數據
     */
    static exportReport(options: ExportOptions): Promise<string>;
    /**
     * 匯出為 JSON 格式
     */
    private static exportToJSON;
    /**
     * 匯出為 CSV 格式
     */
    private static exportToCSV;
    /**
     * 匯出為 PDF 格式（簡化版本）
     */
    private static exportToPDF;
    /**
     * 生成用戶 CSV 內容
     */
    private static generateUserCSV;
    /**
     * 生成訂閱 CSV 內容
     */
    private static generateSubscriptionCSV;
    /**
     * 生成活動 CSV 內容
     */
    private static generateActivityCSV;
    /**
     * 生成檔案 CSV 內容
     */
    private static generateProfileCSV;
    /**
     * 獲取可用的報表類型
     */
    static getAvailableReportTypes(): Array<{
        type: string;
        name: string;
        description: string;
    }>;
}
//# sourceMappingURL=ReportingService.d.ts.map