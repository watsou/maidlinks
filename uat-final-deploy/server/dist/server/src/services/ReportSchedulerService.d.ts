export interface ScheduledReport {
    id: string;
    name: string;
    reportType: 'users' | 'subscriptions' | 'activity' | 'profiles' | 'system' | 'comprehensive';
    schedule: string;
    format: 'csv' | 'json' | 'pdf';
    filters?: any;
    recipients: string[];
    isActive: boolean;
    lastRun?: Date;
    nextRun?: Date;
    createdAt: Date;
    createdBy: string;
}
export interface ReportExecution {
    id: string;
    scheduledReportId: string;
    status: 'running' | 'completed' | 'failed';
    startTime: Date;
    endTime?: Date;
    filePath?: string;
    errorMessage?: string;
    fileSize?: number;
}
export declare class ReportSchedulerService {
    private static scheduledJobs;
    private static isInitialized;
    /**
     * 初始化排程服務
     */
    static initialize(): Promise<void>;
    /**
     * 創建必要的資料表
     */
    private static createTables;
    /**
     * 載入並啟動活躍的排程
     */
    private static loadActiveSchedules;
    /**
     * 創建新的排程報表
     */
    static createScheduledReport(reportData: Omit<ScheduledReport, 'id' | 'createdAt' | 'lastRun' | 'nextRun'>): Promise<ScheduledReport>;
    /**
     * 排程報表執行
     */
    private static scheduleReport;
    /**
     * 執行排程報表
     */
    private static executeScheduledReport;
    /**
     * 計算下次執行時間
     */
    private static getNextRunTime;
    /**
     * 發送報表給收件人
     */
    private static sendReportToRecipients;
    /**
     * 獲取所有排程報表
     */
    static getScheduledReports(options?: {
        page?: number;
        limit?: number;
        isActive?: boolean;
    }): Promise<{
        reports: ScheduledReport[];
        total: number;
        page: number;
        totalPages: number;
    }>;
    /**
     * 更新排程報表
     */
    static updateScheduledReport(reportId: string, updates: Partial<Omit<ScheduledReport, 'id' | 'createdAt' | 'createdBy'>>): Promise<ScheduledReport>;
    /**
     * 刪除排程報表
     */
    static deleteScheduledReport(reportId: string): Promise<void>;
    /**
     * 手動執行排程報表
     */
    static executeReportNow(reportId: string): Promise<string>;
    /**
     * 獲取報表執行歷史
     */
    static getReportExecutions(scheduledReportId?: string, options?: {
        page?: number;
        limit?: number;
    }): Promise<{
        executions: ReportExecution[];
        total: number;
        page: number;
        totalPages: number;
    }>;
    /**
     * 清理舊的報表檔案
     */
    static cleanupOldReports(daysToKeep?: number): Promise<number>;
    /**
     * 停止所有排程任務
     */
    static stopAllSchedules(): void;
    /**
     * 獲取常用的 cron 表達式範例
     */
    static getCronExamples(): Array<{
        expression: string;
        description: string;
    }>;
}
//# sourceMappingURL=ReportSchedulerService.d.ts.map