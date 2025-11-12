/**
 * 簡化版報表系統測試
 * 測試報表和統計系統的核心功能
 */
declare class MockReportingService {
    static generateUserReport(filters?: any): Promise<{
        totalUsers: any;
        newUsers: any;
        activeUsers: any;
        verifiedUsers: any;
        usersByType: {
            employers: any;
            helpers: any;
        };
        usersByNationality: {
            nationality: string;
            count: number;
        }[];
        registrationTrend: {
            date: string;
            count: number;
        }[];
    }>;
    static generateSubscriptionReport(filters?: any): Promise<{
        totalSubscriptions: any;
        activeSubscriptions: any;
        expiredSubscriptions: number;
        totalRevenue: any;
        averageRevenue: number;
        subscriptionsByPlan: {
            planType: string;
            count: number;
            revenue: number;
        }[];
        revenueTrend: {
            date: string;
            revenue: number;
            subscriptions: number;
        }[];
        churnRate: number;
    }>;
    static generateActivityReport(filters?: any): Promise<{
        totalMessages: any;
        totalSearches: number;
        totalProfileViews: number;
        totalContactUnlocks: number;
        averageReplyRate: number;
        activityTrend: {
            date: string;
            messages: number;
            searches: number;
            profileViews: number;
        }[];
        topActiveUsers: {
            userId: string;
            userName: string;
            messageCount: number;
            searchCount: number;
        }[];
    }>;
    static generateProfileReport(filters?: any): Promise<{
        totalProfiles: any;
        verifiedProfiles: any;
        averageCompleteness: any;
        profilesByNationality: {
            nationality: string;
            count: number;
        }[];
        profilesByExperience: {
            experienceLevel: string;
            count: number;
        }[];
        verificationTrend: {
            date: string;
            verified: number;
            pending: number;
        }[];
    }>;
    static generateSystemReport(): Promise<{
        uptime: number;
        totalApiCalls: number;
        averageResponseTime: number;
        errorRate: number;
        databaseSize: number;
        storageUsage: number;
        performanceMetrics: {
            date: string;
            responseTime: number;
            errorCount: number;
            apiCalls: number;
        }[];
    }>;
    static getAvailableReportTypes(): {
        type: string;
        name: string;
        description: string;
    }[];
    static exportReport(options: any): Promise<string>;
}
declare class MockReportSchedulerService {
    private static scheduledReports;
    private static executions;
    static initialize(): Promise<void>;
    static createScheduledReport(reportData: any): Promise<any>;
    static getScheduledReports(): Promise<{
        reports: any[];
        total: number;
        page: number;
        totalPages: number;
    }>;
    static deleteScheduledReport(reportId: string): Promise<void>;
    static getCronExamples(): {
        expression: string;
        description: string;
    }[];
    static stopAllSchedules(): void;
}
/**
 * 執行報表系統測試
 */
declare function runReportingTests(): Promise<void>;
export { runReportingTests, MockReportingService, MockReportSchedulerService };
//# sourceMappingURL=test-reporting-simple.d.ts.map