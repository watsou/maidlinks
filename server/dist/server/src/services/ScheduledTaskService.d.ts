export declare class ScheduledTaskService {
    private static isRunning;
    private static intervalId;
    /**
     * 啟動定期任務
     */
    static start(): void;
    /**
     * 停止定期任務
     */
    static stop(): void;
    /**
     * 執行所有定期任務
     */
    static runScheduledTasks(): Promise<void>;
    /**
     * 處理過期訂閱
     */
    private static processExpiredSubscriptions;
    /**
     * 處理過期的聯繫方式解鎖
     */
    private static processExpiredContactUnlocks;
    /**
     * 發送續費提醒
     */
    private static sendRenewalReminders;
    /**
     * 記錄任務執行結果
     */
    private static logTaskResults;
    /**
     * 手動執行特定任務（用於測試或管理員觸發）
     */
    static runSpecificTask(taskName: string): Promise<{
        success: boolean;
        result?: any;
        message: string;
    }>;
    /**
     * 獲取定期任務狀態
     */
    static getStatus(): {
        isRunning: boolean;
        nextExecutionTime?: Date;
        lastExecutionTime?: Date;
    };
    /**
     * 設定自定義執行間隔（用於測試或特殊需求）
     */
    static setCustomInterval(intervalMs: number): void;
}
export default ScheduledTaskService;
//# sourceMappingURL=ScheduledTaskService.d.ts.map