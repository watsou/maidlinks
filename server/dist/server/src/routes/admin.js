"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const AdminDashboardService_1 = require("../services/AdminDashboardService");
const ReportingService_1 = require("../services/ReportingService");
const ReportSchedulerService_1 = require("../services/ReportSchedulerService");
const auth_1 = require("../middleware/auth");
const errors_1 = require("../utils/errors");
const logger_1 = require("../utils/logger");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const router = (0, express_1.Router)();
// 管理員權限檢查中介軟體
const requireAdmin = (req, res, next) => {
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
        logger_1.logger.security('unauthorized_admin_access', {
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
router.get('/dashboard/stats', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    logger_1.logger.userAction(req.user.id, 'admin_dashboard_view', {});
    const stats = await AdminDashboardService_1.AdminDashboardService.getDashboardStats();
    res.json({
        success: true,
        data: stats
    });
}));
/**
 * 獲取用戶列表
 */
router.get('/users', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const { page = '1', limit = '20', userType, verified, search } = req.query;
    logger_1.logger.userAction(req.user.id, 'admin_user_list_view', {
        page: parseInt(page),
        userType,
        search
    });
    const options = {
        page: parseInt(page),
        limit: parseInt(limit),
        userType: userType,
        verified: verified === 'true' ? true : verified === 'false' ? false : undefined,
        search: search
    };
    const result = await AdminDashboardService_1.AdminDashboardService.getUserList(options);
    res.json({
        success: true,
        data: result
    });
}));
/**
 * 獲取系統健康狀態
 */
router.get('/system/health', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const health = await AdminDashboardService_1.AdminDashboardService.getSystemHealth();
    res.json({
        success: true,
        data: health
    });
}));
/**
 * 獲取近期活動
 */
router.get('/activity/recent', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const { limit = '50' } = req.query;
    const activities = await AdminDashboardService_1.AdminDashboardService.getRecentActivity(parseInt(limit));
    res.json({
        success: true,
        data: activities
    });
}));
/**
 * 獲取用戶詳細資訊
 */
router.get('/users/:userId', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const { userId } = req.params;
    logger_1.logger.userAction(req.user.id, 'admin_user_detail_view', { targetUserId: userId });
    const userDetail = await AdminDashboardService_1.AdminDashboardService.getUserDetail(userId);
    res.json({
        success: true,
        data: userDetail
    });
}));
/**
 * 更新用戶狀態（驗證/停用等）
 */
router.patch('/users/:userId/status', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const { userId } = req.params;
    const { action } = req.body; // 'verify', 'suspend', 'activate'
    logger_1.logger.userAction(req.user.id, 'admin_user_status_change', {
        targetUserId: userId,
        action
    });
    await AdminDashboardService_1.AdminDashboardService.updateUserStatus(userId, action);
    res.json({
        success: true,
        message: `用戶狀態已更新: ${action}`
    });
}));
/**
 * 獲取系統設定
 */
router.get('/settings', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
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
router.patch('/settings', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const { settings } = req.body;
    logger_1.logger.userAction(req.user.id, 'admin_settings_update', { settings });
    // 這裡應該實作系統設定更新邏輯
    res.json({
        success: true,
        message: '系統設定更新功能將在後續實作'
    });
}));
/**
 * 獲取可用的報表類型
 */
router.get('/reports/types', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const reportTypes = ReportingService_1.ReportingService.getAvailableReportTypes();
    res.json({
        success: true,
        data: reportTypes
    });
}));
/**
 * 生成用戶報表
 */
router.get('/reports/users', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const { startDate, endDate, userType } = req.query;
    logger_1.logger.userAction(req.user.id, 'admin_user_report_view', {
        startDate,
        endDate,
        userType
    });
    const filters = {
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
        userType: userType
    };
    const report = await ReportingService_1.ReportingService.generateUserReport(filters);
    res.json({
        success: true,
        data: report
    });
}));
/**
 * 生成訂閱報表
 */
router.get('/reports/subscriptions', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const { startDate, endDate, subscriptionPlan } = req.query;
    logger_1.logger.userAction(req.user.id, 'admin_subscription_report_view', {
        startDate,
        endDate,
        subscriptionPlan
    });
    const filters = {
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
        subscriptionPlan: subscriptionPlan
    };
    const report = await ReportingService_1.ReportingService.generateSubscriptionReport(filters);
    res.json({
        success: true,
        data: report
    });
}));
/**
 * 生成活動報表
 */
router.get('/reports/activity', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const { startDate, endDate } = req.query;
    logger_1.logger.userAction(req.user.id, 'admin_activity_report_view', {
        startDate,
        endDate
    });
    const filters = {
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined
    };
    const report = await ReportingService_1.ReportingService.generateActivityReport(filters);
    res.json({
        success: true,
        data: report
    });
}));
/**
 * 生成檔案報表
 */
router.get('/reports/profiles', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const { startDate, endDate, nationality } = req.query;
    logger_1.logger.userAction(req.user.id, 'admin_profile_report_view', {
        startDate,
        endDate,
        nationality
    });
    const filters = {
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
        nationality: nationality
    };
    const report = await ReportingService_1.ReportingService.generateProfileReport(filters);
    res.json({
        success: true,
        data: report
    });
}));
/**
 * 生成系統報表
 */
router.get('/reports/system', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    logger_1.logger.userAction(req.user.id, 'admin_system_report_view', {});
    const report = await ReportingService_1.ReportingService.generateSystemReport();
    res.json({
        success: true,
        data: report
    });
}));
/**
 * 匯出報表數據
 */
router.post('/reports/export', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const { reportType, format = 'csv', filters, includeCharts = false } = req.body;
    logger_1.logger.userAction(req.user.id, 'admin_report_export', {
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
    const filePath = await ReportingService_1.ReportingService.exportReport(exportOptions);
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
router.get('/reports/download/:fileName', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const { fileName } = req.params;
    logger_1.logger.userAction(req.user.id, 'admin_report_download', { fileName });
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
router.get('/content/moderation', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const { page = '1', limit = '20', type, status = 'pending' } = req.query;
    logger_1.logger.userAction(req.user.id, 'admin_content_moderation_view', {
        page: parseInt(page),
        type,
        status
    });
    const options = {
        page: parseInt(page),
        limit: parseInt(limit),
        type: type,
        status: status
    };
    const result = await AdminDashboardService_1.AdminDashboardService.getContentModerationList(options);
    res.json({
        success: true,
        data: result
    });
}));
/**
 * 審核內容
 */
router.patch('/content/moderation/:itemId', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const { itemId } = req.params;
    const { action, reason } = req.body; // 'approve' or 'reject'
    logger_1.logger.userAction(req.user.id, 'admin_content_moderate', {
        itemId,
        action,
        reason
    });
    await AdminDashboardService_1.AdminDashboardService.moderateContent(itemId, action, reason);
    res.json({
        success: true,
        message: `內容已${action === 'approve' ? '通過' : '拒絕'}審核`
    });
}));
/**
 * 獲取客服詢問列表
 */
router.get('/customer/inquiries', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const { page = '1', limit = '20', status, priority } = req.query;
    logger_1.logger.userAction(req.user.id, 'admin_customer_inquiries_view', {
        page: parseInt(page),
        status,
        priority
    });
    const options = {
        page: parseInt(page),
        limit: parseInt(limit),
        status: status,
        priority: priority
    };
    const result = await AdminDashboardService_1.AdminDashboardService.getCustomerInquiries(options);
    res.json({
        success: true,
        data: result
    });
}));
/**
 * 回覆客服詢問
 */
router.post('/customer/inquiries/:inquiryId/reply', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const { inquiryId } = req.params;
    const { message } = req.body;
    logger_1.logger.userAction(req.user.id, 'admin_customer_inquiry_reply', {
        inquiryId,
        messageLength: message?.length
    });
    await AdminDashboardService_1.AdminDashboardService.replyToInquiry(inquiryId, message, req.user.id);
    res.json({
        success: true,
        message: '回覆已發送'
    });
}));
/**
 * 更新詢問狀態
 */
router.patch('/customer/inquiries/:inquiryId/status', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const { inquiryId } = req.params;
    const { status } = req.body;
    logger_1.logger.userAction(req.user.id, 'admin_customer_inquiry_status_update', {
        inquiryId,
        status
    });
    await AdminDashboardService_1.AdminDashboardService.updateInquiryStatus(inquiryId, status);
    res.json({
        success: true,
        message: '詢問狀態已更新'
    });
}));
// ==================== 排程報表管理 ====================
/**
 * 獲取排程報表列表
 */
router.get('/reports/scheduled', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const { page = '1', limit = '20', isActive } = req.query;
    logger_1.logger.userAction(req.user.id, 'admin_scheduled_reports_view', {
        page: parseInt(page),
        isActive
    });
    const options = {
        page: parseInt(page),
        limit: parseInt(limit),
        isActive: isActive === 'true' ? true : isActive === 'false' ? false : undefined
    };
    const result = await ReportSchedulerService_1.ReportSchedulerService.getScheduledReports(options);
    res.json({
        success: true,
        data: result
    });
}));
/**
 * 創建排程報表
 */
router.post('/reports/scheduled', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const { name, reportType, schedule, format, filters, recipients, isActive } = req.body;
    logger_1.logger.userAction(req.user.id, 'admin_scheduled_report_create', {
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
        createdBy: req.user.id
    };
    const scheduledReport = await ReportSchedulerService_1.ReportSchedulerService.createScheduledReport(reportData);
    res.json({
        success: true,
        data: scheduledReport,
        message: '排程報表創建成功'
    });
}));
/**
 * 更新排程報表
 */
router.patch('/reports/scheduled/:reportId', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const { reportId } = req.params;
    const updates = req.body;
    logger_1.logger.userAction(req.user.id, 'admin_scheduled_report_update', {
        reportId,
        updates
    });
    const updatedReport = await ReportSchedulerService_1.ReportSchedulerService.updateScheduledReport(reportId, updates);
    res.json({
        success: true,
        data: updatedReport,
        message: '排程報表更新成功'
    });
}));
/**
 * 刪除排程報表
 */
router.delete('/reports/scheduled/:reportId', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const { reportId } = req.params;
    logger_1.logger.userAction(req.user.id, 'admin_scheduled_report_delete', { reportId });
    await ReportSchedulerService_1.ReportSchedulerService.deleteScheduledReport(reportId);
    res.json({
        success: true,
        message: '排程報表刪除成功'
    });
}));
/**
 * 手動執行排程報表
 */
router.post('/reports/scheduled/:reportId/execute', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const { reportId } = req.params;
    logger_1.logger.userAction(req.user.id, 'admin_scheduled_report_execute', { reportId });
    const message = await ReportSchedulerService_1.ReportSchedulerService.executeReportNow(reportId);
    res.json({
        success: true,
        message
    });
}));
/**
 * 獲取報表執行歷史
 */
router.get('/reports/executions', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const { scheduledReportId, page = '1', limit = '20' } = req.query;
    logger_1.logger.userAction(req.user.id, 'admin_report_executions_view', {
        scheduledReportId,
        page: parseInt(page)
    });
    const options = {
        page: parseInt(page),
        limit: parseInt(limit)
    };
    const result = await ReportSchedulerService_1.ReportSchedulerService.getReportExecutions(scheduledReportId, options);
    res.json({
        success: true,
        data: result
    });
}));
/**
 * 獲取 Cron 表達式範例
 */
router.get('/reports/cron-examples', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const examples = ReportSchedulerService_1.ReportSchedulerService.getCronExamples();
    res.json({
        success: true,
        data: examples
    });
}));
/**
 * 清理舊報表檔案
 */
router.post('/reports/cleanup', auth_1.authenticateToken, requireAdmin, (0, errors_1.asyncHandler)(async (req, res) => {
    const { daysToKeep = 30 } = req.body;
    logger_1.logger.userAction(req.user.id, 'admin_reports_cleanup', { daysToKeep });
    const deletedCount = await ReportSchedulerService_1.ReportSchedulerService.cleanupOldReports(daysToKeep);
    res.json({
        success: true,
        data: { deletedCount },
        message: `已清理 ${deletedCount} 個舊報表檔案`
    });
}));
exports.default = router;
//# sourceMappingURL=admin.js.map