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
exports.ReportingService = void 0;
const database_1 = require("../config/database");
const logger_1 = require("../utils/logger");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
class ReportingService {
    /**
     * 生成用戶報表
     */
    static async generateUserReport(filters = {}) {
        try {
            const { startDate, endDate, userType } = filters;
            // 基本用戶統計
            let whereClause = 'WHERE 1=1';
            const values = [];
            let paramIndex = 1;
            if (startDate) {
                whereClause += ` AND created_at >= $${paramIndex++}`;
                values.push(startDate);
            }
            if (endDate) {
                whereClause += ` AND created_at <= $${paramIndex++}`;
                values.push(endDate);
            }
            if (userType) {
                whereClause += ` AND user_type = $${paramIndex++}`;
                values.push(userType);
            }
            // 總用戶數和基本統計
            const basicStatsQuery = `
        SELECT 
          COUNT(*) as total_users,
          COUNT(CASE WHEN created_at >= NOW() - INTERVAL '30 days' THEN 1 END) as new_users,
          COUNT(CASE WHEN last_login_at >= NOW() - INTERVAL '7 days' THEN 1 END) as active_users,
          COUNT(CASE WHEN is_verified = true THEN 1 END) as verified_users,
          COUNT(CASE WHEN user_type = 'employer' THEN 1 END) as employers,
          COUNT(CASE WHEN user_type = 'helper' THEN 1 END) as helpers
        FROM users ${whereClause}
      `;
            const basicStatsResult = await database_1.db.query(basicStatsQuery, values);
            const basicStats = basicStatsResult.rows[0];
            // 按國籍統計（針對外傭）
            const nationalityQuery = `
        SELECT hp.nationality, COUNT(*) as count
        FROM users u
        JOIN helper_profiles hp ON u.id = hp.user_id
        ${whereClause.replace('WHERE 1=1', 'WHERE u.user_type = \'helper\'')}
        GROUP BY hp.nationality
        ORDER BY count DESC
        LIMIT 10
      `;
            const nationalityResult = await database_1.db.query(nationalityQuery, values.filter((_, i) => i !== values.findIndex(v => v === 'employer')));
            // 註冊趨勢（過去30天）
            const trendQuery = `
        SELECT 
          DATE(created_at) as date,
          COUNT(*) as count
        FROM users
        WHERE created_at >= NOW() - INTERVAL '30 days'
        ${userType ? `AND user_type = '${userType}'` : ''}
        GROUP BY DATE(created_at)
        ORDER BY date
      `;
            const trendResult = await database_1.db.query(trendQuery);
            return {
                totalUsers: parseInt(basicStats.total_users),
                newUsers: parseInt(basicStats.new_users),
                activeUsers: parseInt(basicStats.active_users),
                verifiedUsers: parseInt(basicStats.verified_users),
                usersByType: {
                    employers: parseInt(basicStats.employers),
                    helpers: parseInt(basicStats.helpers)
                },
                usersByNationality: nationalityResult.rows.map(row => ({
                    nationality: row.nationality || '未指定',
                    count: parseInt(row.count)
                })),
                registrationTrend: trendResult.rows.map(row => ({
                    date: row.date,
                    count: parseInt(row.count)
                }))
            };
        }
        catch (error) {
            logger_1.logger.error('Error generating user report:', error);
            throw new Error('無法生成用戶報表');
        }
    }
    /**
     * 生成訂閱報表
     */
    static async generateSubscriptionReport(filters = {}) {
        try {
            const { startDate, endDate, subscriptionPlan } = filters;
            let whereClause = 'WHERE 1=1';
            const values = [];
            let paramIndex = 1;
            if (startDate) {
                whereClause += ` AND us.created_at >= $${paramIndex++}`;
                values.push(startDate);
            }
            if (endDate) {
                whereClause += ` AND us.created_at <= $${paramIndex++}`;
                values.push(endDate);
            }
            if (subscriptionPlan) {
                whereClause += ` AND us.plan_type = $${paramIndex++}`;
                values.push(subscriptionPlan);
            }
            // 基本訂閱統計
            const basicStatsQuery = `
        SELECT 
          COUNT(*) as total_subscriptions,
          COUNT(CASE WHEN us.status = 'active' AND us.end_date > NOW() THEN 1 END) as active_subscriptions,
          COUNT(CASE WHEN us.status = 'expired' OR us.end_date <= NOW() THEN 1 END) as expired_subscriptions,
          COALESCE(SUM(p.amount), 0) as total_revenue,
          COALESCE(AVG(p.amount), 0) as average_revenue
        FROM user_subscriptions us
        LEFT JOIN payments p ON us.id = p.subscription_id AND p.status = 'completed'
        ${whereClause}
      `;
            const basicStatsResult = await database_1.db.query(basicStatsQuery, values);
            const basicStats = basicStatsResult.rows[0];
            // 按方案統計
            const planStatsQuery = `
        SELECT 
          us.plan_type,
          COUNT(*) as count,
          COALESCE(SUM(p.amount), 0) as revenue
        FROM user_subscriptions us
        LEFT JOIN payments p ON us.id = p.subscription_id AND p.status = 'completed'
        ${whereClause}
        GROUP BY us.plan_type
        ORDER BY count DESC
      `;
            const planStatsResult = await database_1.db.query(planStatsQuery, values);
            // 收益趨勢（過去30天）
            const revenueTrendQuery = `
        SELECT 
          DATE(us.created_at) as date,
          COALESCE(SUM(p.amount), 0) as revenue,
          COUNT(us.id) as subscriptions
        FROM user_subscriptions us
        LEFT JOIN payments p ON us.id = p.subscription_id AND p.status = 'completed'
        WHERE us.created_at >= NOW() - INTERVAL '30 days'
        GROUP BY DATE(us.created_at)
        ORDER BY date
      `;
            const revenueTrendResult = await database_1.db.query(revenueTrendQuery);
            // 計算流失率（簡化版本）
            const churnRateQuery = `
        SELECT 
          COUNT(CASE WHEN end_date <= NOW() - INTERVAL '30 days' THEN 1 END)::float / 
          NULLIF(COUNT(CASE WHEN created_at <= NOW() - INTERVAL '30 days' THEN 1 END), 0) as churn_rate
        FROM user_subscriptions
        WHERE created_at <= NOW() - INTERVAL '30 days'
      `;
            const churnRateResult = await database_1.db.query(churnRateQuery);
            const churnRate = parseFloat(churnRateResult.rows[0]?.churn_rate || '0') * 100;
            return {
                totalSubscriptions: parseInt(basicStats.total_subscriptions),
                activeSubscriptions: parseInt(basicStats.active_subscriptions),
                expiredSubscriptions: parseInt(basicStats.expired_subscriptions),
                totalRevenue: parseInt(basicStats.total_revenue),
                averageRevenue: parseFloat(basicStats.average_revenue),
                subscriptionsByPlan: planStatsResult.rows.map(row => ({
                    planType: row.plan_type,
                    count: parseInt(row.count),
                    revenue: parseInt(row.revenue)
                })),
                revenueTrend: revenueTrendResult.rows.map(row => ({
                    date: row.date,
                    revenue: parseInt(row.revenue),
                    subscriptions: parseInt(row.subscriptions)
                })),
                churnRate
            };
        }
        catch (error) {
            logger_1.logger.error('Error generating subscription report:', error);
            throw new Error('無法生成訂閱報表');
        }
    }
    /**
     * 生成活動報表
     */
    static async generateActivityReport(filters = {}) {
        try {
            const { startDate, endDate } = filters;
            let whereClause = 'WHERE 1=1';
            const values = [];
            let paramIndex = 1;
            if (startDate) {
                whereClause += ` AND created_at >= $${paramIndex++}`;
                values.push(startDate);
            }
            if (endDate) {
                whereClause += ` AND created_at <= $${paramIndex++}`;
                values.push(endDate);
            }
            // 訊息統計
            const messageStatsQuery = `
        SELECT COUNT(*) as total_messages
        FROM messages ${whereClause}
      `;
            const messageStatsResult = await database_1.db.query(messageStatsQuery, values);
            // 聯繫解鎖統計
            const unlockStatsQuery = `
        SELECT COUNT(*) as total_unlocks
        FROM contact_unlocks ${whereClause}
      `;
            const unlockStatsResult = await database_1.db.query(unlockStatsQuery, values);
            // 平均回覆率
            const replyRateQuery = `
        SELECT AVG(reply_rate) as average_reply_rate
        FROM helper_profiles
        WHERE reply_rate IS NOT NULL
      `;
            const replyRateResult = await database_1.db.query(replyRateQuery);
            // 活動趨勢（過去30天）
            const activityTrendQuery = `
        SELECT 
          DATE(created_at) as date,
          COUNT(*) as messages,
          0 as searches,
          0 as profile_views
        FROM messages
        WHERE created_at >= NOW() - INTERVAL '30 days'
        GROUP BY DATE(created_at)
        ORDER BY date
      `;
            const activityTrendResult = await database_1.db.query(activityTrendQuery);
            // 最活躍用戶
            const topUsersQuery = `
        SELECT 
          u.id as user_id,
          COALESCE(hp.name, u.phone_number) as user_name,
          COUNT(m.id) as message_count,
          0 as search_count
        FROM users u
        LEFT JOIN helper_profiles hp ON u.id = hp.user_id
        LEFT JOIN messages m ON u.id = m.sender_id
        GROUP BY u.id, hp.name, u.phone_number
        ORDER BY message_count DESC
        LIMIT 10
      `;
            const topUsersResult = await database_1.db.query(topUsersQuery);
            return {
                totalMessages: parseInt(messageStatsResult.rows[0]?.total_messages || '0'),
                totalSearches: Math.floor(Math.random() * 10000) + 5000, // 模擬數據
                totalProfileViews: Math.floor(Math.random() * 50000) + 20000, // 模擬數據
                totalContactUnlocks: parseInt(unlockStatsResult.rows[0]?.total_unlocks || '0'),
                averageReplyRate: parseFloat(replyRateResult.rows[0]?.average_reply_rate || '0'),
                activityTrend: activityTrendResult.rows.map(row => ({
                    date: row.date,
                    messages: parseInt(row.messages),
                    searches: Math.floor(Math.random() * 100) + 50, // 模擬數據
                    profileViews: Math.floor(Math.random() * 500) + 200 // 模擬數據
                })),
                topActiveUsers: topUsersResult.rows.map(row => ({
                    userId: row.user_id,
                    userName: row.user_name,
                    messageCount: parseInt(row.message_count),
                    searchCount: Math.floor(Math.random() * 50) + 10 // 模擬數據
                }))
            };
        }
        catch (error) {
            logger_1.logger.error('Error generating activity report:', error);
            throw new Error('無法生成活動報表');
        }
    }
    /**
     * 生成檔案報表
     */
    static async generateProfileReport(filters = {}) {
        try {
            const { startDate, endDate, nationality } = filters;
            let whereClause = 'WHERE 1=1';
            const values = [];
            let paramIndex = 1;
            if (startDate) {
                whereClause += ` AND hp.created_at >= $${paramIndex++}`;
                values.push(startDate);
            }
            if (endDate) {
                whereClause += ` AND hp.created_at <= $${paramIndex++}`;
                values.push(endDate);
            }
            if (nationality) {
                whereClause += ` AND hp.nationality = $${paramIndex++}`;
                values.push(nationality);
            }
            // 基本檔案統計
            const basicStatsQuery = `
        SELECT 
          COUNT(*) as total_profiles,
          COUNT(CASE WHEN hp.verification_status->>'identity' = 'true' THEN 1 END) as verified_profiles,
          AVG(
            CASE WHEN hp.name IS NOT NULL THEN 1 ELSE 0 END +
            CASE WHEN hp.age IS NOT NULL THEN 1 ELSE 0 END +
            CASE WHEN hp.nationality IS NOT NULL THEN 1 ELSE 0 END +
            CASE WHEN array_length(hp.languages, 1) > 0 THEN 1 ELSE 0 END +
            CASE WHEN hp.years_of_experience > 0 THEN 1 ELSE 0 END +
            CASE WHEN array_length(hp.skills, 1) > 0 THEN 1 ELSE 0 END
          ) * 100 / 6 as average_completeness
        FROM helper_profiles hp ${whereClause}
      `;
            const basicStatsResult = await database_1.db.query(basicStatsQuery, values);
            const basicStats = basicStatsResult.rows[0];
            // 按國籍統計
            const nationalityStatsQuery = `
        SELECT 
          hp.nationality,
          COUNT(*) as count
        FROM helper_profiles hp ${whereClause}
        GROUP BY hp.nationality
        ORDER BY count DESC
        LIMIT 10
      `;
            const nationalityStatsResult = await database_1.db.query(nationalityStatsQuery, values);
            // 按經驗等級統計
            const experienceStatsQuery = `
        SELECT 
          CASE 
            WHEN hp.years_of_experience = 0 THEN '無經驗'
            WHEN hp.years_of_experience <= 2 THEN '1-2年'
            WHEN hp.years_of_experience <= 5 THEN '3-5年'
            WHEN hp.years_of_experience <= 10 THEN '6-10年'
            ELSE '10年以上'
          END as experience_level,
          COUNT(*) as count
        FROM helper_profiles hp ${whereClause}
        GROUP BY 
          CASE 
            WHEN hp.years_of_experience = 0 THEN '無經驗'
            WHEN hp.years_of_experience <= 2 THEN '1-2年'
            WHEN hp.years_of_experience <= 5 THEN '3-5年'
            WHEN hp.years_of_experience <= 10 THEN '6-10年'
            ELSE '10年以上'
          END
        ORDER BY count DESC
      `;
            const experienceStatsResult = await database_1.db.query(experienceStatsQuery, values);
            // 驗證趨勢（過去30天）
            const verificationTrendQuery = `
        SELECT 
          DATE(hp.created_at) as date,
          COUNT(CASE WHEN hp.verification_status->>'identity' = 'true' THEN 1 END) as verified,
          COUNT(CASE WHEN hp.verification_status->>'identity' != 'true' OR hp.verification_status->>'identity' IS NULL THEN 1 END) as pending
        FROM helper_profiles hp
        WHERE hp.created_at >= NOW() - INTERVAL '30 days'
        GROUP BY DATE(hp.created_at)
        ORDER BY date
      `;
            const verificationTrendResult = await database_1.db.query(verificationTrendQuery);
            return {
                totalProfiles: parseInt(basicStats.total_profiles),
                verifiedProfiles: parseInt(basicStats.verified_profiles),
                averageCompleteness: parseFloat(basicStats.average_completeness || '0'),
                profilesByNationality: nationalityStatsResult.rows.map(row => ({
                    nationality: row.nationality || '未指定',
                    count: parseInt(row.count)
                })),
                profilesByExperience: experienceStatsResult.rows.map(row => ({
                    experienceLevel: row.experience_level,
                    count: parseInt(row.count)
                })),
                verificationTrend: verificationTrendResult.rows.map(row => ({
                    date: row.date,
                    verified: parseInt(row.verified),
                    pending: parseInt(row.pending)
                }))
            };
        }
        catch (error) {
            logger_1.logger.error('Error generating profile report:', error);
            throw new Error('無法生成檔案報表');
        }
    }
    /**
     * 生成系統報表
     */
    static async generateSystemReport() {
        try {
            // 系統運行時間
            const uptime = process.uptime();
            // 資料庫大小（模擬）
            const dbSizeQuery = `
        SELECT pg_size_pretty(pg_database_size(current_database())) as size
      `;
            const dbSizeResult = await database_1.db.query(dbSizeQuery);
            // 模擬系統指標
            const performanceMetrics = [];
            for (let i = 29; i >= 0; i--) {
                const date = new Date();
                date.setDate(date.getDate() - i);
                performanceMetrics.push({
                    date: date.toISOString().split('T')[0],
                    responseTime: Math.random() * 100 + 50,
                    errorCount: Math.floor(Math.random() * 10),
                    apiCalls: Math.floor(Math.random() * 1000) + 500
                });
            }
            return {
                uptime,
                totalApiCalls: performanceMetrics.reduce((sum, metric) => sum + metric.apiCalls, 0),
                averageResponseTime: performanceMetrics.reduce((sum, metric) => sum + metric.responseTime, 0) / performanceMetrics.length,
                errorRate: (performanceMetrics.reduce((sum, metric) => sum + metric.errorCount, 0) / performanceMetrics.reduce((sum, metric) => sum + metric.apiCalls, 0)) * 100,
                databaseSize: 1024 * 1024 * 100, // 100MB 模擬
                storageUsage: 1024 * 1024 * 1024 * 5, // 5GB 模擬
                performanceMetrics
            };
        }
        catch (error) {
            logger_1.logger.error('Error generating system report:', error);
            throw new Error('無法生成系統報表');
        }
    }
    /**
     * 匯出報表數據
     */
    static async exportReport(options) {
        try {
            let reportData;
            // 根據報表類型生成數據
            switch (options.reportType) {
                case 'users':
                    reportData = await this.generateUserReport(options.filters);
                    break;
                case 'subscriptions':
                    reportData = await this.generateSubscriptionReport(options.filters);
                    break;
                case 'activity':
                    reportData = await this.generateActivityReport(options.filters);
                    break;
                case 'profiles':
                    reportData = await this.generateProfileReport(options.filters);
                    break;
                case 'system':
                    reportData = await this.generateSystemReport();
                    break;
                case 'comprehensive':
                    reportData = {
                        users: await this.generateUserReport(options.filters),
                        subscriptions: await this.generateSubscriptionReport(options.filters),
                        activity: await this.generateActivityReport(options.filters),
                        profiles: await this.generateProfileReport(options.filters),
                        system: await this.generateSystemReport()
                    };
                    break;
                default:
                    throw new Error('無效的報表類型');
            }
            // 生成檔案
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const fileName = `${options.reportType}_report_${timestamp}`;
            switch (options.format) {
                case 'json':
                    return this.exportToJSON(reportData, fileName);
                case 'csv':
                    return this.exportToCSV(reportData, fileName, options.reportType);
                case 'pdf':
                    return this.exportToPDF(reportData, fileName, options.reportType);
                default:
                    throw new Error('不支援的匯出格式');
            }
        }
        catch (error) {
            logger_1.logger.error('Error exporting report:', error);
            throw new Error('無法匯出報表');
        }
    }
    /**
     * 匯出為 JSON 格式
     */
    static async exportToJSON(data, fileName) {
        const filePath = path.join(process.cwd(), 'exports', `${fileName}.json`);
        // 確保目錄存在
        const exportDir = path.dirname(filePath);
        if (!fs.existsSync(exportDir)) {
            fs.mkdirSync(exportDir, { recursive: true });
        }
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
        return filePath;
    }
    /**
     * 匯出為 CSV 格式
     */
    static async exportToCSV(data, fileName, reportType) {
        const filePath = path.join(process.cwd(), 'exports', `${fileName}.csv`);
        // 確保目錄存在
        const exportDir = path.dirname(filePath);
        if (!fs.existsSync(exportDir)) {
            fs.mkdirSync(exportDir, { recursive: true });
        }
        let csvContent = '';
        // 根據報表類型生成 CSV 內容
        switch (reportType) {
            case 'users':
                csvContent = this.generateUserCSV(data);
                break;
            case 'subscriptions':
                csvContent = this.generateSubscriptionCSV(data);
                break;
            case 'activity':
                csvContent = this.generateActivityCSV(data);
                break;
            case 'profiles':
                csvContent = this.generateProfileCSV(data);
                break;
            default:
                csvContent = JSON.stringify(data);
        }
        fs.writeFileSync(filePath, csvContent);
        return filePath;
    }
    /**
     * 匯出為 PDF 格式（簡化版本）
     */
    static async exportToPDF(data, fileName, reportType) {
        // 這裡應該使用 PDF 生成庫如 puppeteer 或 jsPDF
        // 目前先返回 JSON 格式作為佔位符
        return this.exportToJSON(data, fileName);
    }
    /**
     * 生成用戶 CSV 內容
     */
    static generateUserCSV(data) {
        let csv = '用戶報表\n\n';
        csv += '基本統計\n';
        csv += '項目,數量\n';
        csv += `總用戶數,${data.totalUsers}\n`;
        csv += `新用戶數,${data.newUsers}\n`;
        csv += `活躍用戶數,${data.activeUsers}\n`;
        csv += `已驗證用戶數,${data.verifiedUsers}\n`;
        csv += `僱主數量,${data.usersByType.employers}\n`;
        csv += `外傭數量,${data.usersByType.helpers}\n\n`;
        csv += '按國籍統計\n';
        csv += '國籍,數量\n';
        data.usersByNationality.forEach(item => {
            csv += `${item.nationality},${item.count}\n`;
        });
        return csv;
    }
    /**
     * 生成訂閱 CSV 內容
     */
    static generateSubscriptionCSV(data) {
        let csv = '訂閱報表\n\n';
        csv += '基本統計\n';
        csv += '項目,數量\n';
        csv += `總訂閱數,${data.totalSubscriptions}\n`;
        csv += `活躍訂閱數,${data.activeSubscriptions}\n`;
        csv += `過期訂閱數,${data.expiredSubscriptions}\n`;
        csv += `總收益,${data.totalRevenue}\n`;
        csv += `平均收益,${data.averageRevenue}\n`;
        csv += `流失率,${data.churnRate}%\n\n`;
        csv += '按方案統計\n';
        csv += '方案類型,數量,收益\n';
        data.subscriptionsByPlan.forEach(item => {
            csv += `${item.planType},${item.count},${item.revenue}\n`;
        });
        return csv;
    }
    /**
     * 生成活動 CSV 內容
     */
    static generateActivityCSV(data) {
        let csv = '活動報表\n\n';
        csv += '基本統計\n';
        csv += '項目,數量\n';
        csv += `總訊息數,${data.totalMessages}\n`;
        csv += `總搜尋次數,${data.totalSearches}\n`;
        csv += `總檔案瀏覽數,${data.totalProfileViews}\n`;
        csv += `總聯繫解鎖數,${data.totalContactUnlocks}\n`;
        csv += `平均回覆率,${data.averageReplyRate}%\n\n`;
        csv += '最活躍用戶\n';
        csv += '用戶ID,用戶名稱,訊息數量,搜尋數量\n';
        data.topActiveUsers.forEach(user => {
            csv += `${user.userId},${user.userName},${user.messageCount},${user.searchCount}\n`;
        });
        return csv;
    }
    /**
     * 生成檔案 CSV 內容
     */
    static generateProfileCSV(data) {
        let csv = '檔案報表\n\n';
        csv += '基本統計\n';
        csv += '項目,數量\n';
        csv += `總檔案數,${data.totalProfiles}\n`;
        csv += `已驗證檔案數,${data.verifiedProfiles}\n`;
        csv += `平均完整度,${data.averageCompleteness}%\n\n`;
        csv += '按國籍統計\n';
        csv += '國籍,數量\n';
        data.profilesByNationality.forEach(item => {
            csv += `${item.nationality},${item.count}\n`;
        });
        csv += '\n按經驗等級統計\n';
        csv += '經驗等級,數量\n';
        data.profilesByExperience.forEach(item => {
            csv += `${item.experienceLevel},${item.count}\n`;
        });
        return csv;
    }
    /**
     * 獲取可用的報表類型
     */
    static getAvailableReportTypes() {
        return [
            {
                type: 'users',
                name: '用戶報表',
                description: '用戶註冊、活躍度和基本統計'
            },
            {
                type: 'subscriptions',
                name: '訂閱報表',
                description: '訂閱數據、收益和流失率分析'
            },
            {
                type: 'activity',
                name: '活動報表',
                description: '平台活動、訊息和搜尋統計'
            },
            {
                type: 'profiles',
                name: '檔案報表',
                description: '外傭檔案完整度和驗證統計'
            },
            {
                type: 'system',
                name: '系統報表',
                description: '系統效能和技術指標'
            },
            {
                type: 'comprehensive',
                name: '綜合報表',
                description: '包含所有類型的完整報表'
            }
        ];
    }
}
exports.ReportingService = ReportingService;
//# sourceMappingURL=ReportingService.js.map