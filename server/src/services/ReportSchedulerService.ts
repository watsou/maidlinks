import { ReportingService, ExportOptions } from './ReportingService';
import { logger } from '../utils/logger';
import { db } from '../config/database';
import { QueryResult } from 'pg';
import * as cron from 'node-cron';
import * as fs from 'fs';
import * as path from 'path';

export interface ScheduledReport {
  id: string;
  name: string;
  reportType: 'users' | 'subscriptions' | 'activity' | 'profiles' | 'system' | 'comprehensive';
  schedule: string; // cron expression
  format: 'csv' | 'json' | 'pdf';
  filters?: any;
  recipients: string[]; // email addresses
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

export class ReportSchedulerService {
  private static scheduledJobs: Map<string, cron.ScheduledTask> = new Map();
  private static isInitialized = false;

  /**
   * 初始化排程服務
   */
  static async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      // 創建排程報表表格（如果不存在）
      await this.createTables();
      
      // 載入並啟動所有活躍的排程報表
      await this.loadActiveSchedules();
      
      this.isInitialized = true;
      logger.info('Report scheduler service initialized');
    } catch (error: any) {
      logger.error('Failed to initialize report scheduler service:', error);
      throw error;
    }
  }

  /**
   * 創建必要的資料表
   */
  private static async createTables(): Promise<void> {
    const createScheduledReportsTable = `
      CREATE TABLE IF NOT EXISTS scheduled_reports (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        report_type VARCHAR(50) NOT NULL,
        schedule VARCHAR(100) NOT NULL,
        format VARCHAR(10) NOT NULL DEFAULT 'csv',
        filters JSONB,
        recipients TEXT[],
        is_active BOOLEAN DEFAULT true,
        last_run TIMESTAMP,
        next_run TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW(),
        created_by UUID REFERENCES users(id),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `;

    const createReportExecutionsTable = `
      CREATE TABLE IF NOT EXISTS report_executions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        scheduled_report_id UUID REFERENCES scheduled_reports(id) ON DELETE CASCADE,
        status VARCHAR(20) NOT NULL DEFAULT 'running',
        start_time TIMESTAMP DEFAULT NOW(),
        end_time TIMESTAMP,
        file_path TEXT,
        error_message TEXT,
        file_size BIGINT,
        created_at TIMESTAMP DEFAULT NOW()
      )
    `;

    await db.query(createScheduledReportsTable);
    await db.query(createReportExecutionsTable);
  }

  /**
   * 載入並啟動活躍的排程
   */
  private static async loadActiveSchedules(): Promise<void> {
    try {
      const query = `
        SELECT * FROM scheduled_reports 
        WHERE is_active = true
        ORDER BY created_at
      `;
      const result: QueryResult = await db.query(query);
      
      for (const row of result.rows) {
        const scheduledReport: ScheduledReport = {
          id: row.id,
          name: row.name,
          reportType: row.report_type,
          schedule: row.schedule,
          format: row.format,
          filters: row.filters,
          recipients: row.recipients || [],
          isActive: row.is_active,
          lastRun: row.last_run,
          nextRun: row.next_run,
          createdAt: row.created_at,
          createdBy: row.created_by
        };

        await this.scheduleReport(scheduledReport);
      }

      logger.info(`Loaded ${result.rows.length} active scheduled reports`);
    } catch (error: any) {
      logger.error('Error loading active schedules:', error);
      throw error;
    }
  }

  /**
   * 創建新的排程報表
   */
  static async createScheduledReport(reportData: Omit<ScheduledReport, 'id' | 'createdAt' | 'lastRun' | 'nextRun'>): Promise<ScheduledReport> {
    try {
      // 驗證 cron 表達式
      if (!cron.validate(reportData.schedule)) {
        throw new Error('無效的 cron 表達式');
      }

      // 計算下次執行時間
      const nextRun = this.getNextRunTime(reportData.schedule);

      const query = `
        INSERT INTO scheduled_reports (
          name, report_type, schedule, format, filters, recipients, is_active, next_run, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *
      `;
      
      const values = [
        reportData.name,
        reportData.reportType,
        reportData.schedule,
        reportData.format,
        JSON.stringify(reportData.filters || {}),
        reportData.recipients,
        reportData.isActive,
        nextRun,
        reportData.createdBy
      ];

      const result: QueryResult = await db.query(query, values);
      const row = result.rows[0];

      const scheduledReport: ScheduledReport = {
        id: row.id,
        name: row.name,
        reportType: row.report_type,
        schedule: row.schedule,
        format: row.format,
        filters: row.filters,
        recipients: row.recipients || [],
        isActive: row.is_active,
        lastRun: row.last_run,
        nextRun: row.next_run,
        createdAt: row.created_at,
        createdBy: row.created_by
      };

      // 如果是活躍的，立即排程
      if (scheduledReport.isActive) {
        await this.scheduleReport(scheduledReport);
      }

      logger.info(`Created scheduled report: ${scheduledReport.name}`);
      return scheduledReport;
    } catch (error: any) {
      logger.error('Error creating scheduled report:', error);
      throw new Error('無法創建排程報表');
    }
  }

  /**
   * 排程報表執行
   */
  private static async scheduleReport(scheduledReport: ScheduledReport): Promise<void> {
    try {
      // 如果已經有相同 ID 的任務，先停止它
      if (this.scheduledJobs.has(scheduledReport.id)) {
        this.scheduledJobs.get(scheduledReport.id)?.stop();
        this.scheduledJobs.delete(scheduledReport.id);
      }

      // 創建新的排程任務
      const task = cron.schedule(scheduledReport.schedule, async () => {
        await this.executeScheduledReport(scheduledReport.id);
      }, {
        // scheduled: true, // 移除不存在的屬性
        timezone: 'Asia/Taipei'
      });

      this.scheduledJobs.set(scheduledReport.id, task);
      
      logger.info(`Scheduled report "${scheduledReport.name}" with cron: ${scheduledReport.schedule}`);
    } catch (error: any) {
      logger.error(`Error scheduling report ${scheduledReport.id}:`, error);
      throw error;
    }
  }

  /**
   * 執行排程報表
   */
  private static async executeScheduledReport(scheduledReportId: string): Promise<void> {
    let executionId: string | null = null;
    
    try {
      // 獲取排程報表詳情
      const reportQuery = `
        SELECT * FROM scheduled_reports WHERE id = $1 AND is_active = true
      `;
      const reportResult: QueryResult = await db.query(reportQuery, [scheduledReportId]);
      
      if (reportResult.rows.length === 0) {
        logger.warn(`Scheduled report ${scheduledReportId} not found or inactive`);
        return;
      }

      const reportData = reportResult.rows[0];
      
      // 創建執行記錄
      const executionQuery = `
        INSERT INTO report_executions (scheduled_report_id, status, start_time)
        VALUES ($1, 'running', NOW())
        RETURNING id
      `;
      const executionResult: QueryResult = await db.query(executionQuery, [scheduledReportId]);
      executionId = executionResult.rows[0].id;

      logger.info(`Starting scheduled report execution: ${reportData.name}`);

      // 準備匯出選項
      const exportOptions: ExportOptions = {
        format: reportData.format,
        reportType: reportData.report_type,
        filters: reportData.filters || {}
      };

      // 生成報表
      const filePath = await ReportingService.exportReport(exportOptions);
      const fileStats = fs.statSync(filePath);

      // 更新執行記錄為成功
      await db.query(`
        UPDATE report_executions 
        SET status = 'completed', end_time = NOW(), file_path = $1, file_size = $2
        WHERE id = $3
      `, [filePath, fileStats.size, executionId]);

      // 更新排程報表的最後執行時間和下次執行時間
      const nextRun = this.getNextRunTime(reportData.schedule);
      await db.query(`
        UPDATE scheduled_reports 
        SET last_run = NOW(), next_run = $1, updated_at = NOW()
        WHERE id = $2
      `, [nextRun, scheduledReportId]);

      // 發送報表（如果有收件人）
      if (reportData.recipients && reportData.recipients.length > 0) {
        await this.sendReportToRecipients(reportData.recipients, filePath, reportData.name);
      }

      logger.info(`Completed scheduled report execution: ${reportData.name}`);
    } catch (error: any) {
      logger.error(`Error executing scheduled report ${scheduledReportId}:`, error);
      
      // 更新執行記錄為失敗
      if (executionId) {
        await db.query(`
          UPDATE report_executions 
          SET status = 'failed', end_time = NOW(), error_message = $1
          WHERE id = $2
        `, [(error as Error).message, executionId]);
      }
    }
  }

  /**
   * 計算下次執行時間
   */
  private static getNextRunTime(cronExpression: string): Date {
    try {
      // 這裡應該使用 cron 解析庫來計算下次執行時間
      // 目前簡化為 1 小時後
      const nextRun = new Date();
      nextRun.setHours(nextRun.getHours() + 1);
      return nextRun;
    } catch (error: any) {
      logger.error('Error calculating next run time:', error);
      const fallback = new Date();
      fallback.setHours(fallback.getHours() + 24); // 24小時後
      return fallback;
    }
  }

  /**
   * 發送報表給收件人
   */
  private static async sendReportToRecipients(recipients: string[], filePath: string, reportName: string): Promise<void> {
    try {
      // 這裡應該整合郵件服務來發送報表
      // 目前只記錄日誌
      logger.info(`Report "${reportName}" should be sent to: ${recipients.join(', ')}`);
      logger.info(`Report file path: ${filePath}`);
      
      // 實際實作應該：
      // 1. 使用 nodemailer 或類似服務發送郵件
      // 2. 將報表檔案作為附件
      // 3. 包含報表摘要在郵件內容中
    } catch (error: any) {
      logger.error('Error sending report to recipients:', error);
    }
  }

  /**
   * 獲取所有排程報表
   */
  static async getScheduledReports(options: {
    page?: number;
    limit?: number;
    isActive?: boolean;
  } = {}): Promise<{
    reports: ScheduledReport[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    try {
      const page = options.page || 1;
      const limit = options.limit || 20;
      const offset = (page - 1) * limit;

      let whereClause = 'WHERE 1=1';
      const values: any[] = [];
      let paramIndex = 1;

      if (options.isActive !== undefined) {
        whereClause += ` AND is_active = $${paramIndex++}`;
        values.push(options.isActive);
      }

      // 獲取總數
      const countQuery = `SELECT COUNT(*) as total FROM scheduled_reports ${whereClause}`;
      const countResult: QueryResult = await db.query(countQuery, values);
      const total = parseInt(countResult.rows[0].total);

      // 獲取報表列表
      const reportsQuery = `
        SELECT sr.*, u.phone_number as creator_phone
        FROM scheduled_reports sr
        LEFT JOIN users u ON sr.created_by = u.id
        ${whereClause}
        ORDER BY sr.created_at DESC
        LIMIT $${paramIndex++} OFFSET $${paramIndex++}
      `;
      values.push(limit, offset);
      
      const reportsResult: QueryResult = await db.query(reportsQuery, values);

      const reports: ScheduledReport[] = reportsResult.rows.map(row => ({
        id: row.id,
        name: row.name,
        reportType: row.report_type,
        schedule: row.schedule,
        format: row.format,
        filters: row.filters,
        recipients: row.recipients || [],
        isActive: row.is_active,
        lastRun: row.last_run,
        nextRun: row.next_run,
        createdAt: row.created_at,
        createdBy: row.created_by
      }));

      return {
        reports,
        total,
        page,
        totalPages: Math.ceil(total / limit)
      };
    } catch (error: any) {
      logger.error('Error getting scheduled reports:', error);
      throw new Error('無法獲取排程報表列表');
    }
  }

  /**
   * 更新排程報表
   */
  static async updateScheduledReport(
    reportId: string, 
    updates: Partial<Omit<ScheduledReport, 'id' | 'createdAt' | 'createdBy'>>
  ): Promise<ScheduledReport> {
    try {
      const updateFields: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      if (updates.name !== undefined) {
        updateFields.push(`name = $${paramIndex++}`);
        values.push(updates.name);
      }
      if (updates.schedule !== undefined) {
        if (!cron.validate(updates.schedule)) {
          throw new Error('無效的 cron 表達式');
        }
        updateFields.push(`schedule = $${paramIndex++}`);
        values.push(updates.schedule);
        
        // 重新計算下次執行時間
        const nextRun = this.getNextRunTime(updates.schedule);
        updateFields.push(`next_run = $${paramIndex++}`);
        values.push(nextRun);
      }
      if (updates.format !== undefined) {
        updateFields.push(`format = $${paramIndex++}`);
        values.push(updates.format);
      }
      if (updates.filters !== undefined) {
        updateFields.push(`filters = $${paramIndex++}`);
        values.push(JSON.stringify(updates.filters));
      }
      if (updates.recipients !== undefined) {
        updateFields.push(`recipients = $${paramIndex++}`);
        values.push(updates.recipients);
      }
      if (updates.isActive !== undefined) {
        updateFields.push(`is_active = $${paramIndex++}`);
        values.push(updates.isActive);
      }

      updateFields.push(`updated_at = NOW()`);
      values.push(reportId);

      const query = `
        UPDATE scheduled_reports 
        SET ${updateFields.join(', ')}
        WHERE id = $${paramIndex}
        RETURNING *
      `;

      const result: QueryResult = await db.query(query, values);
      
      if (result.rows.length === 0) {
        throw new Error('排程報表不存在');
      }

      const row = result.rows[0];
      const updatedReport: ScheduledReport = {
        id: row.id,
        name: row.name,
        reportType: row.report_type,
        schedule: row.schedule,
        format: row.format,
        filters: row.filters,
        recipients: row.recipients || [],
        isActive: row.is_active,
        lastRun: row.last_run,
        nextRun: row.next_run,
        createdAt: row.created_at,
        createdBy: row.created_by
      };

      // 重新排程任務
      if (updates.schedule !== undefined || updates.isActive !== undefined) {
        if (this.scheduledJobs.has(reportId)) {
          this.scheduledJobs.get(reportId)?.stop();
          this.scheduledJobs.delete(reportId);
        }

        if (updatedReport.isActive) {
          await this.scheduleReport(updatedReport);
        }
      }

      logger.info(`Updated scheduled report: ${updatedReport.name}`);
      return updatedReport;
    } catch (error: any) {
      logger.error('Error updating scheduled report:', error);
      throw new Error('無法更新排程報表');
    }
  }

  /**
   * 刪除排程報表
   */
  static async deleteScheduledReport(reportId: string): Promise<void> {
    try {
      // 停止排程任務
      if (this.scheduledJobs.has(reportId)) {
        this.scheduledJobs.get(reportId)?.stop();
        this.scheduledJobs.delete(reportId);
      }

      // 刪除資料庫記錄
      const query = `DELETE FROM scheduled_reports WHERE id = $1`;
      const result: QueryResult = await db.query(query, [reportId]);

      if (result.rowCount === 0) {
        throw new Error('排程報表不存在');
      }

      logger.info(`Deleted scheduled report: ${reportId}`);
    } catch (error: any) {
      logger.error('Error deleting scheduled report:', error);
      throw new Error('無法刪除排程報表');
    }
  }

  /**
   * 手動執行排程報表
   */
  static async executeReportNow(reportId: string): Promise<string> {
    try {
      await this.executeScheduledReport(reportId);
      return '報表執行已開始';
    } catch (error: any) {
      logger.error('Error executing report now:', error);
      throw new Error('無法執行報表');
    }
  }

  /**
   * 獲取報表執行歷史
   */
  static async getReportExecutions(
    scheduledReportId?: string,
    options: { page?: number; limit?: number } = {}
  ): Promise<{
    executions: ReportExecution[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    try {
      const page = options.page || 1;
      const limit = options.limit || 20;
      const offset = (page - 1) * limit;

      let whereClause = 'WHERE 1=1';
      const values: any[] = [];
      let paramIndex = 1;

      if (scheduledReportId) {
        whereClause += ` AND scheduled_report_id = $${paramIndex++}`;
        values.push(scheduledReportId);
      }

      // 獲取總數
      const countQuery = `SELECT COUNT(*) as total FROM report_executions ${whereClause}`;
      const countResult: QueryResult = await db.query(countQuery, values);
      const total = parseInt(countResult.rows[0].total);

      // 獲取執行列表
      const executionsQuery = `
        SELECT re.*, sr.name as report_name
        FROM report_executions re
        LEFT JOIN scheduled_reports sr ON re.scheduled_report_id = sr.id
        ${whereClause}
        ORDER BY re.start_time DESC
        LIMIT $${paramIndex++} OFFSET $${paramIndex++}
      `;
      values.push(limit, offset);
      
      const executionsResult: QueryResult = await db.query(executionsQuery, values);

      const executions: ReportExecution[] = executionsResult.rows.map(row => ({
        id: row.id,
        scheduledReportId: row.scheduled_report_id,
        status: row.status,
        startTime: row.start_time,
        endTime: row.end_time,
        filePath: row.file_path,
        errorMessage: row.error_message,
        fileSize: row.file_size
      }));

      return {
        executions,
        total,
        page,
        totalPages: Math.ceil(total / limit)
      };
    } catch (error: any) {
      logger.error('Error getting report executions:', error);
      throw new Error('無法獲取報表執行歷史');
    }
  }

  /**
   * 清理舊的報表檔案
   */
  static async cleanupOldReports(daysToKeep: number = 30): Promise<number> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

      // 獲取要刪除的檔案
      const query = `
        SELECT file_path FROM report_executions 
        WHERE end_time < $1 AND file_path IS NOT NULL
      `;
      const result: QueryResult = await db.query(query, [cutoffDate]);

      let deletedCount = 0;
      
      // 刪除檔案
      for (const row of result.rows) {
        try {
          if (fs.existsSync(row.file_path)) {
            fs.unlinkSync(row.file_path);
            deletedCount++;
          }
        } catch (error: any) {
          logger.warn(`Failed to delete report file: ${row.file_path}`, error);
        }
      }

      // 刪除資料庫記錄
      await db.query(`
        DELETE FROM report_executions 
        WHERE end_time < $1
      `, [cutoffDate]);

      logger.info(`Cleaned up ${deletedCount} old report files`);
      return deletedCount;
    } catch (error: any) {
      logger.error('Error cleaning up old reports:', error);
      throw new Error('無法清理舊報表');
    }
  }

  /**
   * 停止所有排程任務
   */
  static stopAllSchedules(): void {
    this.scheduledJobs.forEach((task, id) => {
      task.stop();
      logger.info(`Stopped scheduled report: ${id}`);
    });
    this.scheduledJobs.clear();
    logger.info('All scheduled reports stopped');
  }

  /**
   * 獲取常用的 cron 表達式範例
   */
  static getCronExamples(): Array<{
    expression: string;
    description: string;
  }> {
    return [
      { expression: '0 9 * * *', description: '每天上午 9:00' },
      { expression: '0 9 * * 1', description: '每週一上午 9:00' },
      { expression: '0 9 1 * *', description: '每月 1 日上午 9:00' },
      { expression: '0 */6 * * *', description: '每 6 小時' },
      { expression: '0 9 1 1,4,7,10 *', description: '每季度第一天上午 9:00' },
      { expression: '0 0 * * 0', description: '每週日午夜' }
    ];
  }
}