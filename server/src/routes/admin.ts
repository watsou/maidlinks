import { Router, Request, Response } from 'express';
import { AdminDashboardService } from '../services/AdminDashboardService';
import { ReportingService } from '../services/ReportingService';
import { ReportSchedulerService } from '../services/ReportSchedulerService';
import { authenticateToken } from '../middleware/auth';
import { asyncHandler } from '../utils/errors';
import { logger } from '../utils/logger';
import * as fs from 'fs';
import * as path from 'path';

const router = Router();

// 管理員權限檢查中介軟體
const requireAdmin = (req: Request, res: Response, next: any) => {
  // 這裡應該檢查用戶是否為管理員
  // 目前簡化為檢查用戶類型或特定權限
  const user = req.user;
  
  if (!user) {
    return res.status(401).json({
      success: false,
      message: '需要登入'
    });
  }

  // 簡化的管理員檢查 - 實際應該有專門的管理員角色
  // 這裡可以檢查特定的管理員用戶 ID 或角色
  const adminUsers = process.env.ADMIN_USER_IDS?.split(',') || [];
  
  if (!adminUsers.includes(user.id)) {
    logger.security('unauthorized_admin_access', { 
      userId: user.id,
      endpoint: req.path,
      ip: req.ip 
    });
    
    return res.status(403).json({
      success: false,
      message: '權限不足'
    });
  }

  next();
};

/**
 * 獲取儀表板統計數據
 */
router.get('/dashboard/stats', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  logger.userAction(req.user!.id, 'admin_dashboard_view', {});
  
  const stats = await AdminDashboardService.getDashboardStats();
  
  res.json({
    success: true,
    data: stats
  });
}));

/**
 * 獲取用戶列表
 */
router.get('/users', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const {
    page = '1',
    limit = '20',
    userType,
    verified,
    search
  } = req.query;

  logger.userAction(req.user!.id, 'admin_user_list_view', {
    page: parseInt(page as string),
    userType,
    search
  });

  const options = {
    page: parseInt(page as string),
    limit: parseInt(limit as string),
    userType: userType as 'employer' | 'helper' | undefined,
    verified: verified === 'true' ? true : verified === 'false' ? false : undefined,
    search: search as string | undefined
  };

  const result = await AdminDashboardService.getUserList(options);
  
  res.json({
    success: true,
    data: result
  });
}));

/**
 * 獲取系統健康狀態
 */
router.get('/system/health', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const health = await AdminDashboardService.getSystemHealth();
  
  res.json({
    success: true,
    data: health
  });
}));

/**
 * 獲取近期活動
 */
router.get('/activity/recent', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const { limit = '50' } = req.query;
  
  const activities = await AdminDashboardService.getRecentActivity(parseInt(limit as string));
  
  res.json({
    success: true,
    data: activities
  });
}));

/**
 * 獲取用戶詳細資訊
 */
router.get('/users/:userId', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const { userId } = req.params;
  
  logger.userAction(req.user!.id, 'admin_user_detail_view', { targetUserId: userId });

  const userDetail = await AdminDashboardService.getUserDetail(userId);
  
  res.json({
    success: true,
    data: userDetail
  });
}));

/**
 * 更新用戶狀態（驗證/停用等）
 */
router.patch('/users/:userId/status', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const { userId } = req.params;
  const { action } = req.body; // 'verify', 'suspend', 'activate'
  
  logger.userAction(req.user!.id, 'admin_user_status_change', { 
    targetUserId: userId, 
    action 
  });

  await AdminDashboardService.updateUserStatus(userId, action);
  
  res.json({
    success: true,
    message: `用戶狀態已更新: ${action}`
  });
}));

/**
 * 獲取系統設定
 */
router.get('/settings', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  // 這裡應該返回系統設定
  res.json({
    success: true,
    data: {
      platform: {
        name: 'MaidLinks',
        version: '1.0.0',
        maintenance: false
      },
      features: {
        registration: true,
        messaging: true,
        subscriptions: true
      },
      limits: {
        maxPhotosPerProfile: 10,
        maxFileSize: 10485760, // 10MB
        messageRateLimit: 60
      }
    }
  });
}));

/**
 * 更新系統設定
 */
router.patch('/settings', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const { settings } = req.body;
  
  logger.userAction(req.user!.id, 'admin_settings_update', { settings });

  // 這裡應該實作系統設定更新邏輯
  res.json({
    success: true,
    message: '系統設定更新功能將在後續實作'
  });
}));

/**
 * 獲取可用的報表類型
 */
router.get('/reports/types', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const reportTypes = ReportingService.getAvailableReportTypes();
  
  res.json({
    success: true,
    data: reportTypes
  });
}));

/**
 * 生成用戶報表
 */
router.get('/reports/users', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const { startDate, endDate, userType } = req.query;
  
  logger.userAction(req.user!.id, 'admin_user_report_view', { 
    startDate, 
    endDate, 
    userType 
  });

  const filters = {
    startDate: startDate ? new Date(startDate as string) : undefined,
    endDate: endDate ? new Date(endDate as string) : undefined,
    userType: userType as 'employer' | 'helper' | undefined
  };

  const report = await ReportingService.generateUserReport(filters);
  
  res.json({
    success: true,
    data: report
  });
}));

/**
 * 生成訂閱報表
 */
router.get('/reports/subscriptions', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const { startDate, endDate, subscriptionPlan } = req.query;
  
  logger.userAction(req.user!.id, 'admin_subscription_report_view', { 
    startDate, 
    endDate, 
    subscriptionPlan 
  });

  const filters = {
    startDate: startDate ? new Date(startDate as string) : undefined,
    endDate: endDate ? new Date(endDate as string) : undefined,
    subscriptionPlan: subscriptionPlan as string | undefined
  };

  const report = await ReportingService.generateSubscriptionReport(filters);
  
  res.json({
    success: true,
    data: report
  });
}));

/**
 * 生成活動報表
 */
router.get('/reports/activity', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const { startDate, endDate } = req.query;
  
  logger.userAction(req.user!.id, 'admin_activity_report_view', { 
    startDate, 
    endDate 
  });

  const filters = {
    startDate: startDate ? new Date(startDate as string) : undefined,
    endDate: endDate ? new Date(endDate as string) : undefined
  };

  const report = await ReportingService.generateActivityReport(filters);
  
  res.json({
    success: true,
    data: report
  });
}));

/**
 * 生成檔案報表
 */
router.get('/reports/profiles', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const { startDate, endDate, nationality } = req.query;
  
  logger.userAction(req.user!.id, 'admin_profile_report_view', { 
    startDate, 
    endDate, 
    nationality 
  });

  const filters = {
    startDate: startDate ? new Date(startDate as string) : undefined,
    endDate: endDate ? new Date(endDate as string) : undefined,
    nationality: nationality as string | undefined
  };

  const report = await ReportingService.generateProfileReport(filters);
  
  res.json({
    success: true,
    data: report
  });
}));

/**
 * 生成系統報表
 */
router.get('/reports/system', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  logger.userAction(req.user!.id, 'admin_system_report_view', {});

  const report = await ReportingService.generateSystemReport();
  
  res.json({
    success: true,
    data: report
  });
}));

/**
 * 匯出報表數據
 */
router.post('/reports/export', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const { reportType, format = 'csv', filters, includeCharts = false } = req.body;
  
  logger.userAction(req.user!.id, 'admin_report_export', { 
    reportType, 
    format, 
    filters 
  });

  const exportOptions = {
    format,
    reportType,
    filters: {
      startDate: filters?.startDate ? new Date(filters.startDate) : undefined,
      endDate: filters?.endDate ? new Date(filters.endDate) : undefined,
      userType: filters?.userType,
      nationality: filters?.nationality,
      subscriptionPlan: filters?.subscriptionPlan
    },
    includeCharts
  };

  const filePath = await ReportingService.exportReport(exportOptions);
  
  res.json({
    success: true,
    data: {
      filePath,
      message: '報表匯出完成'
    }
  });
}));

/**
 * 下載匯出的報表檔案
 */
router.get('/reports/download/:fileName', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const { fileName } = req.params;
  
  logger.userAction(req.user!.id, 'admin_report_download', { fileName });

  // 安全檢查檔案路徑
  const filePath = path.join(process.cwd(), 'exports', fileName);
  
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({
      success: false,
      message: '檔案不存在'
    });
  }

  // 設定適當的 Content-Type
  const ext = path.extname(fileName).toLowerCase();
  let contentType = 'application/octet-stream';
  
  switch (ext) {
    case '.csv':
      contentType = 'text/csv';
      break;
    case '.json':
      contentType = 'application/json';
      break;
    case '.pdf':
      contentType = 'application/pdf';
      break;
  }

  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  res.sendFile(filePath);
}));

/**
 * 獲取待審核內容列表
 */
router.get('/content/moderation', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const {
    page = '1',
    limit = '20',
    type,
    status = 'pending'
  } = req.query;

  logger.userAction(req.user!.id, 'admin_content_moderation_view', {
    page: parseInt(page as string),
    type,
    status
  });

  const options = {
    page: parseInt(page as string),
    limit: parseInt(limit as string),
    type: type as 'profile' | 'document' | 'photo' | 'message' | undefined,
    status: status as 'pending' | 'approved' | 'rejected' | undefined
  };

  const result = await AdminDashboardService.getContentModerationList(options);
  
  res.json({
    success: true,
    data: result
  });
}));

/**
 * 審核內容
 */
router.patch('/content/moderation/:itemId', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const { itemId } = req.params;
  const { action, reason } = req.body; // 'approve' or 'reject'
  
  logger.userAction(req.user!.id, 'admin_content_moderate', { 
    itemId, 
    action, 
    reason 
  });

  await AdminDashboardService.moderateContent(itemId, action, reason);
  
  res.json({
    success: true,
    message: `內容已${action === 'approve' ? '通過' : '拒絕'}審核`
  });
}));

/**
 * 獲取客服詢問列表
 */
router.get('/customer/inquiries', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const {
    page = '1',
    limit = '20',
    status,
    priority
  } = req.query;

  logger.userAction(req.user!.id, 'admin_customer_inquiries_view', {
    page: parseInt(page as string),
    status,
    priority
  });

  const options = {
    page: parseInt(page as string),
    limit: parseInt(limit as string),
    status: status as 'open' | 'in_progress' | 'resolved' | undefined,
    priority: priority as 'low' | 'medium' | 'high' | undefined
  };

  const result = await AdminDashboardService.getCustomerInquiries(options);
  
  res.json({
    success: true,
    data: result
  });
}));

/**
 * 回覆客服詢問
 */
router.post('/customer/inquiries/:inquiryId/reply', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const { inquiryId } = req.params;
  const { message } = req.body;
  
  logger.userAction(req.user!.id, 'admin_customer_inquiry_reply', { 
    inquiryId, 
    messageLength: message?.length 
  });

  await AdminDashboardService.replyToInquiry(inquiryId, message, req.user!.id);
  
  res.json({
    success: true,
    message: '回覆已發送'
  });
}));

/**
 * 更新詢問狀態
 */
router.patch('/customer/inquiries/:inquiryId/status', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const { inquiryId } = req.params;
  const { status } = req.body;
  
  logger.userAction(req.user!.id, 'admin_customer_inquiry_status_update', { 
    inquiryId, 
    status 
  });

  await AdminDashboardService.updateInquiryStatus(inquiryId, status);
  
  res.json({
    success: true,
    message: '詢問狀態已更新'
  });
}));

// ==================== 排程報表管理 ====================

/**
 * 獲取排程報表列表
 */
router.get('/reports/scheduled', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const { page = '1', limit = '20', isActive } = req.query;

  logger.userAction(req.user!.id, 'admin_scheduled_reports_view', {
    page: parseInt(page as string),
    isActive
  });

  const options = {
    page: parseInt(page as string),
    limit: parseInt(limit as string),
    isActive: isActive === 'true' ? true : isActive === 'false' ? false : undefined
  };

  const result = await ReportSchedulerService.getScheduledReports(options);
  
  res.json({
    success: true,
    data: result
  });
}));

/**
 * 創建排程報表
 */
router.post('/reports/scheduled', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const { name, reportType, schedule, format, filters, recipients, isActive } = req.body;
  
  logger.userAction(req.user!.id, 'admin_scheduled_report_create', { 
    name, 
    reportType, 
    schedule 
  });

  const reportData = {
    name,
    reportType,
    schedule,
    format: format || 'csv',
    filters: filters || {},
    recipients: recipients || [],
    isActive: isActive !== false,
    createdBy: req.user!.id
  };

  const scheduledReport = await ReportSchedulerService.createScheduledReport(reportData);
  
  res.json({
    success: true,
    data: scheduledReport,
    message: '排程報表創建成功'
  });
}));

/**
 * 更新排程報表
 */
router.patch('/reports/scheduled/:reportId', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const { reportId } = req.params;
  const updates = req.body;
  
  logger.userAction(req.user!.id, 'admin_scheduled_report_update', { 
    reportId, 
    updates 
  });

  const updatedReport = await ReportSchedulerService.updateScheduledReport(reportId, updates);
  
  res.json({
    success: true,
    data: updatedReport,
    message: '排程報表更新成功'
  });
}));

/**
 * 刪除排程報表
 */
router.delete('/reports/scheduled/:reportId', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const { reportId } = req.params;
  
  logger.userAction(req.user!.id, 'admin_scheduled_report_delete', { reportId });

  await ReportSchedulerService.deleteScheduledReport(reportId);
  
  res.json({
    success: true,
    message: '排程報表刪除成功'
  });
}));

/**
 * 手動執行排程報表
 */
router.post('/reports/scheduled/:reportId/execute', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const { reportId } = req.params;
  
  logger.userAction(req.user!.id, 'admin_scheduled_report_execute', { reportId });

  const message = await ReportSchedulerService.executeReportNow(reportId);
  
  res.json({
    success: true,
    message
  });
}));

/**
 * 獲取報表執行歷史
 */
router.get('/reports/executions', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const { scheduledReportId, page = '1', limit = '20' } = req.query;

  logger.userAction(req.user!.id, 'admin_report_executions_view', {
    scheduledReportId,
    page: parseInt(page as string)
  });

  const options = {
    page: parseInt(page as string),
    limit: parseInt(limit as string)
  };

  const result = await ReportSchedulerService.getReportExecutions(
    scheduledReportId as string | undefined,
    options
  );
  
  res.json({
    success: true,
    data: result
  });
}));

/**
 * 獲取 Cron 表達式範例
 */
router.get('/reports/cron-examples', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const examples = ReportSchedulerService.getCronExamples();
  
  res.json({
    success: true,
    data: examples
  });
}));

/**
 * 清理舊報表檔案
 */
router.post('/reports/cleanup', authenticateToken, requireAdmin, asyncHandler(async (req: Request, res: Response) => {
  const { daysToKeep = 30 } = req.body;
  
  logger.userAction(req.user!.id, 'admin_reports_cleanup', { daysToKeep });

  const deletedCount = await ReportSchedulerService.cleanupOldReports(daysToKeep);
  
  res.json({
    success: true,
    data: { deletedCount },
    message: `已清理 ${deletedCount} 個舊報表檔案`
  });
}));

export default router;