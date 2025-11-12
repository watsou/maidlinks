import { ContactUnlockService } from './ContactUnlockService';
import { SubscriptionService } from './SubscriptionService';
import { logger } from '../utils/logger';
import { BusinessMetrics } from '../utils/monitoring';

export class ScheduledTaskService {
  private static isRunning = false;
  private static intervalId: NodeJS.Timeout | null = null;

  /**
   * 啟動定期任務
   */
  static start(): void {
    if (this.isRunning) {
      logger.warn('Scheduled tasks are already running');
      return;
    }

    this.isRunning = true;
    
    // 每小時執行一次定期任務
    this.intervalId = setInterval(async () => {
      await this.runScheduledTasks();
    }, 60 * 60 * 1000); // 1 hour

    // 立即執行一次
    this.runScheduledTasks();

    logger.info('Scheduled tasks started');
  }

  /**
   * 停止定期任務
   */
  static stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    this.isRunning = false;
    logger.info('Scheduled tasks stopped');
  }

  /**
   * 執行所有定期任務
   */
  static async runScheduledTasks(): Promise<void> {
    const startTime = Date.now();
    
    try {
      logger.info('Starting scheduled tasks execution');

      // 並行執行各項任務
      const [
        subscriptionResult,
        contactUnlockResult,
        renewalResult
      ] = await Promise.allSettled([
        this.processExpiredSubscriptions(),
        this.processExpiredContactUnlocks(),
        this.sendRenewalReminders()
      ]);

      // 記錄執行結果
      this.logTaskResults('processExpiredSubscriptions', subscriptionResult);
      this.logTaskResults('processExpiredContactUnlocks', contactUnlockResult);
      this.logTaskResults('sendRenewalReminders', renewalResult);

      const executionTime = Date.now() - startTime;
      
      logger.info('Scheduled tasks completed', {
        executionTimeMs: executionTime,
        tasksCompleted: 3
      });

      // 記錄業務指標
      BusinessMetrics.recordEvent('scheduled_tasks_completed');

    } catch (error: any) {
      logger.error('Error during scheduled tasks execution', error);
      BusinessMetrics.recordEvent('scheduled_tasks_error');
    }
  }

  /**
   * 處理過期訂閱
   */
  private static async processExpiredSubscriptions(): Promise<{
    processedCount: number;
  }> {
    try {
      logger.info('Processing expired subscriptions');
      
      await SubscriptionService.processExpiredSubscriptions();
      
      // 獲取處理統計（這裡簡化處理，實際可以從 SubscriptionService 返回詳細統計）
      const processedCount = 0; // 實際應該從 processExpiredSubscriptions 返回

      logger.info('Expired subscriptions processed', {
        processedCount
      });

      return { processedCount };

    } catch (error: any) {
      logger.error('Failed to process expired subscriptions', error);
      throw error;
    }
  }

  /**
   * 處理過期的聯繫方式解鎖
   */
  private static async processExpiredContactUnlocks(): Promise<{
    deactivatedCount: number;
    affectedEmployers: string[];
  }> {
    try {
      logger.info('Processing expired contact unlocks');
      
      const result = await ContactUnlockService.handleSubscriptionExpiry();
      
      logger.info('Expired contact unlocks processed', {
        deactivatedCount: result.deactivatedCount,
        affectedEmployersCount: result.affectedEmployers.length
      });

      return result;

    } catch (error: any) {
      logger.error('Failed to process expired contact unlocks', error);
      throw error;
    }
  }

  /**
   * 發送續費提醒
   */
  private static async sendRenewalReminders(): Promise<{
    remindersSent: number;
    errors: number;
  }> {
    try {
      logger.info('Sending renewal reminders');
      
      const result = await ContactUnlockService.sendRenewalReminders();
      
      logger.info('Renewal reminders sent', {
        remindersSent: result.remindersSent,
        errors: result.errors
      });

      return result;

    } catch (error: any) {
      logger.error('Failed to send renewal reminders', error);
      throw error;
    }
  }

  /**
   * 記錄任務執行結果
   */
  private static logTaskResults(
    taskName: string, 
    result: PromiseSettledResult<any>
  ): void {
    if (result.status === 'fulfilled') {
      logger.info(`Task ${taskName} completed successfully`, {
        result: result.value
      });
    } else {
      logger.error(`Task ${taskName} failed`, result.reason);
    }
  }

  /**
   * 手動執行特定任務（用於測試或管理員觸發）
   */
  static async runSpecificTask(taskName: string): Promise<{
    success: boolean;
    result?: any;
    message: string;
  }> {
    try {
      let result: any;

      switch (taskName) {
        case 'processExpiredSubscriptions':
          result = await this.processExpiredSubscriptions();
          break;

        case 'processExpiredContactUnlocks':
          result = await this.processExpiredContactUnlocks();
          break;

        case 'sendRenewalReminders':
          result = await this.sendRenewalReminders();
          break;

        default:
          return {
            success: false,
            message: `未知的任務名稱: ${taskName}`
          };
      }

      return {
        success: true,
        result,
        message: `任務 ${taskName} 執行成功`
      };

    } catch (error: any) {
      logger.error(`Failed to run specific task: ${taskName}`, error);
      
      return {
        success: false,
        message: `任務 ${taskName} 執行失敗: ${(error as Error).message}`
      };
    }
  }

  /**
   * 獲取定期任務狀態
   */
  static getStatus(): {
    isRunning: boolean;
    nextExecutionTime?: Date;
    lastExecutionTime?: Date;
  } {
    return {
      isRunning: this.isRunning,
      // 這裡可以添加更詳細的狀態資訊
      nextExecutionTime: this.isRunning ? new Date(Date.now() + 60 * 60 * 1000) : undefined
    };
  }

  /**
   * 設定自定義執行間隔（用於測試或特殊需求）
   */
  static setCustomInterval(intervalMs: number): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }

    if (this.isRunning) {
      this.intervalId = setInterval(async () => {
        await this.runScheduledTasks();
      }, intervalMs);

      logger.info('Custom interval set for scheduled tasks', {
        intervalMs
      });
    }
  }
}

export default ScheduledTaskService;