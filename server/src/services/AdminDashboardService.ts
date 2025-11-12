import { db } from '../config/database';
import { QueryResult } from 'pg';
import { UserModel } from '../models/User';
import { HelperProfileModel } from '../models/HelperProfile';
import { EmployerProfileModel } from '../models/EmployerProfile';
import { SubscriptionModel } from '../models/Subscription';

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

export class AdminDashboardService {
  /**
   * 獲取儀表板統計數據
   */
  static async getDashboardStats(): Promise<DashboardStats> {
    try {
      const [
        userStats,
        profileStats,
        subscriptionStats,
        activityStats,
        systemStats
      ] = await Promise.all([
        this.getUserStats(),
        this.getProfileStats(),
        this.getSubscriptionStats(),
        this.getActivityStats(),
        this.getSystemStats()
      ]);

      return {
        users: userStats,
        profiles: profileStats,
        subscriptions: subscriptionStats,
        activity: activityStats,
        system: systemStats
      };
    } catch (error: any) {
      console.error('Error fetching dashboard stats:', error);
      throw new Error('無法獲取儀表板統計數據');
    }
  }

  /**
   * 獲取用戶統計
   */
  private static async getUserStats() {
    const basicStats = await UserModel.getStats();
    
    // 獲取本月新用戶數
    const newUsersQuery = `
      SELECT COUNT(*) as new_users
      FROM users
      WHERE created_at >= DATE_TRUNC('month', NOW())
    `;
    const newUsersResult: QueryResult = await db.query(newUsersQuery);
    
    // 獲取本週活躍用戶數
    const activeUsersQuery = `
      SELECT COUNT(*) as active_users
      FROM users
      WHERE last_login_at >= NOW() - INTERVAL '7 days'
    `;
    const activeUsersResult: QueryResult = await db.query(activeUsersQuery);

    return {
      total: basicStats.totalUsers,
      employers: basicStats.employers,
      helpers: basicStats.helpers,
      verified: basicStats.verifiedUsers,
      newThisMonth: parseInt(newUsersResult.rows[0].new_users),
      activeThisWeek: parseInt(activeUsersResult.rows[0].active_users)
    };
  }

  /**
   * 獲取檔案統計
   */
  private static async getProfileStats() {
    const helperProfilesQuery = `
      SELECT COUNT(*) as total_profiles
      FROM helper_profiles
    `;
    const helperProfilesResult: QueryResult = await db.query(helperProfilesQuery);

    const verifiedHelpersQuery = `
      SELECT COUNT(*) as verified_helpers
      FROM helper_profiles
      WHERE verification_status->>'identity' = 'true'
    `;
    const verifiedHelpersResult: QueryResult = await db.query(verifiedHelpersQuery);

    // 計算檔案完整度統計
    const completenessQuery = `
      SELECT 
        COUNT(CASE WHEN (
          CASE WHEN name IS NOT NULL THEN 1 ELSE 0 END +
          CASE WHEN age IS NOT NULL THEN 1 ELSE 0 END +
          CASE WHEN nationality IS NOT NULL THEN 1 ELSE 0 END +
          CASE WHEN array_length(languages, 1) > 0 THEN 1 ELSE 0 END +
          CASE WHEN years_of_experience > 0 THEN 1 ELSE 0 END +
          CASE WHEN array_length(skills, 1) > 0 THEN 1 ELSE 0 END
        ) >= 5 THEN 1 END) as complete_profiles,
        COUNT(*) as total_profiles,
        AVG(
          CASE WHEN name IS NOT NULL THEN 1 ELSE 0 END +
          CASE WHEN age IS NOT NULL THEN 1 ELSE 0 END +
          CASE WHEN nationality IS NOT NULL THEN 1 ELSE 0 END +
          CASE WHEN array_length(languages, 1) > 0 THEN 1 ELSE 0 END +
          CASE WHEN years_of_experience > 0 THEN 1 ELSE 0 END +
          CASE WHEN array_length(skills, 1) > 0 THEN 1 ELSE 0 END
        ) * 100 / 6 as avg_completeness
      FROM helper_profiles
    `;
    const completenessResult: QueryResult = await db.query(completenessQuery);
    const completenessRow = completenessResult.rows[0];

    return {
      totalHelperProfiles: parseInt(helperProfilesResult.rows[0].total_profiles),
      verifiedHelpers: parseInt(verifiedHelpersResult.rows[0].verified_helpers),
      profileCompleteness: {
        complete: parseInt(completenessRow.complete_profiles || '0'),
        incomplete: parseInt(completenessRow.total_profiles || '0') - parseInt(completenessRow.complete_profiles || '0'),
        averageCompleteness: parseFloat(completenessRow.avg_completeness || '0')
      }
    };
  }

  /**
   * 獲取訂閱統計
   */
  private static async getSubscriptionStats() {
    const activeSubscriptionsQuery = `
      SELECT COUNT(*) as active_subscriptions
      FROM user_subscriptions
      WHERE status = 'active' AND end_date > NOW()
    `;
    const activeSubscriptionsResult: QueryResult = await db.query(activeSubscriptionsQuery);

    const totalRevenueQuery = `
      SELECT COALESCE(SUM(amount), 0) as total_revenue
      FROM payments
      WHERE status = 'completed'
    `;
    const totalRevenueResult: QueryResult = await db.query(totalRevenueQuery);

    const monthlyRevenueQuery = `
      SELECT COALESCE(SUM(amount), 0) as monthly_revenue
      FROM payments
      WHERE status = 'completed' 
        AND created_at >= DATE_TRUNC('month', NOW())
    `;
    const monthlyRevenueResult: QueryResult = await db.query(monthlyRevenueQuery);

    const expiringSubscriptions = await SubscriptionModel.getExpiringSubscriptions(7);

    return {
      activeSubscriptions: parseInt(activeSubscriptionsResult.rows[0].active_subscriptions),
      totalRevenue: parseInt(totalRevenueResult.rows[0].total_revenue),
      monthlyRevenue: parseInt(monthlyRevenueResult.rows[0].monthly_revenue),
      expiringSubscriptions: expiringSubscriptions.length
    };
  }

  /**
   * 獲取活動統計
   */
  private static async getActivityStats() {
    const totalMessagesQuery = `
      SELECT COUNT(*) as total_messages
      FROM messages
    `;
    const totalMessagesResult: QueryResult = await db.query(totalMessagesQuery);

    const weeklyMessagesQuery = `
      SELECT COUNT(*) as weekly_messages
      FROM messages
      WHERE created_at >= NOW() - INTERVAL '7 days'
    `;
    const weeklyMessagesResult: QueryResult = await db.query(weeklyMessagesQuery);

    // 模擬搜尋統計（實際應該從搜尋日誌中獲取）
    const totalSearches = Math.floor(Math.random() * 10000) + 5000;
    const searchesThisWeek = Math.floor(Math.random() * 500) + 200;

    return {
      totalMessages: parseInt(totalMessagesResult.rows[0].total_messages),
      messagesThisWeek: parseInt(weeklyMessagesResult.rows[0].weekly_messages),
      totalSearches,
      searchesThisWeek
    };
  }

  /**
   * 獲取系統統計
   */
  private static async getSystemStats() {
    const uptime = process.uptime();
    
    return {
      serverStatus: 'healthy' as const,
      databaseConnections: 10, // 模擬數據
      uptime,
      lastBackup: new Date(Date.now() - 24 * 60 * 60 * 1000) // 昨天
    };
  }

  /**
   * 獲取用戶列表
   */
  static async getUserList(options: {
    page?: number;
    limit?: number;
    userType?: 'employer' | 'helper';
    verified?: boolean;
    search?: string;
  } = {}): Promise<{ users: UserListItem[]; total: number; page: number; totalPages: number }> {
    const page = options.page || 1;
    const limit = options.limit || 20;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const values: any[] = [];
    let paramIndex = 1;

    if (options.userType) {
      whereClause += ` AND u.user_type = $${paramIndex++}`;
      values.push(options.userType);
    }

    if (options.verified !== undefined) {
      whereClause += ` AND u.is_verified = $${paramIndex++}`;
      values.push(options.verified);
    }

    if (options.search) {
      whereClause += ` AND (u.phone_number ILIKE $${paramIndex++} OR hp.name ILIKE $${paramIndex++})`;
      values.push(`%${options.search}%`, `%${options.search}%`);
    }

    // 獲取總數
    const countQuery = `
      SELECT COUNT(DISTINCT u.id) as total
      FROM users u
      LEFT JOIN helper_profiles hp ON u.id = hp.user_id
      ${whereClause}
    `;
    const countResult: QueryResult = await db.query(countQuery, values);
    const total = parseInt(countResult.rows[0].total);

    // 獲取用戶列表
    const usersQuery = `
      SELECT DISTINCT
        u.id,
        u.phone_number,
        u.user_type,
        u.is_verified,
        u.created_at,
        u.last_login_at,
        hp.name as helper_name,
        CASE 
          WHEN u.user_type = 'helper' AND hp.user_id IS NOT NULL THEN true
          WHEN u.user_type = 'employer' AND ep.user_id IS NOT NULL THEN true
          ELSE false
        END as profile_complete,
        CASE 
          WHEN us.status = 'active' AND us.end_date > NOW() THEN 'active'
          WHEN us.id IS NOT NULL THEN 'expired'
          ELSE 'none'
        END as subscription_status
      FROM users u
      LEFT JOIN helper_profiles hp ON u.id = hp.user_id
      LEFT JOIN employer_profiles ep ON u.id = ep.user_id
      LEFT JOIN user_subscriptions us ON u.id = us.user_id
      ${whereClause}
      ORDER BY u.created_at DESC
      LIMIT $${paramIndex++} OFFSET $${paramIndex++}
    `;
    
    values.push(limit, offset);
    const usersResult: QueryResult = await db.query(usersQuery, values);

    const users: UserListItem[] = usersResult.rows.map(row => ({
      id: row.id,
      phoneNumber: row.phone_number,
      userType: row.user_type,
      isVerified: row.is_verified,
      createdAt: new Date(row.created_at),
      lastLoginAt: new Date(row.last_login_at),
      profileComplete: row.profile_complete,
      subscriptionStatus: row.subscription_status
    }));

    return {
      users,
      total,
      page,
      totalPages: Math.ceil(total / limit)
    };
  }

  /**
   * 獲取系統健康狀態
   */
  static async getSystemHealth(): Promise<SystemHealth> {
    try {
      // 檢查資料庫連接
      const dbCheck = await this.checkDatabaseHealth();
      
      // 檢查 Redis（模擬）
      const redisCheck = true;
      
      // 檢查 WhatsApp API（模擬）
      const whatsappCheck = true;
      
      // 檢查儲存服務（模擬）
      const storageCheck = true;

      const allChecksPass = dbCheck && redisCheck && whatsappCheck && storageCheck;
      
      return {
        status: allChecksPass ? 'healthy' : 'warning',
        checks: {
          database: dbCheck,
          redis: redisCheck,
          whatsapp: whatsappCheck,
          storage: storageCheck
        },
        metrics: {
          responseTime: Math.random() * 100 + 50, // 模擬響應時間
          memoryUsage: Math.random() * 30 + 40,   // 模擬記憶體使用率
          cpuUsage: Math.random() * 20 + 10       // 模擬 CPU 使用率
        }
      };
    } catch (error: any) {
      console.error('Error checking system health:', error);
      return {
        status: 'error',
        checks: {
          database: false,
          redis: false,
          whatsapp: false,
          storage: false
        },
        metrics: {
          responseTime: 0,
          memoryUsage: 0,
          cpuUsage: 0
        }
      };
    }
  }

  /**
   * 檢查資料庫健康狀態
   */
  private static async checkDatabaseHealth(): Promise<boolean> {
    try {
      const result: QueryResult = await db.query('SELECT 1');
      return result.rows.length > 0;
    } catch (error: any) {
      console.error('Database health check failed:', error);
      return false;
    }
  }

  /**
   * 獲取近期活動日誌
   */
  static async getRecentActivity(limit: number = 50): Promise<Array<{
    id: string;
    type: 'user_registration' | 'subscription_created' | 'profile_verified' | 'message_sent';
    description: string;
    userId?: string;
    timestamp: Date;
  }>> {
    // 這裡應該從實際的活動日誌表中獲取數據
    // 目前返回模擬數據
    const activities = [];
    const types = ['user_registration', 'subscription_created', 'profile_verified', 'message_sent'];
    
    for (let i = 0; i < Math.min(limit, 20); i++) {
      const type = types[Math.floor(Math.random() * types.length)] as any;
      activities.push({
        id: `activity_${i}`,
        type,
        description: this.getActivityDescription(type),
        userId: `user_${Math.floor(Math.random() * 1000)}`,
        timestamp: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000)
      });
    }
    
    return activities.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  /**
   * 獲取活動描述
   */
  private static getActivityDescription(type: string): string {
    switch (type) {
      case 'user_registration':
        return '新用戶註冊';
      case 'subscription_created':
        return '用戶購買訂閱';
      case 'profile_verified':
        return '外傭檔案通過驗證';
      case 'message_sent':
        return '發送平台訊息';
      default:
        return '系統活動';
    }
  }

  /**
   * 獲取用戶詳細資訊
   */
  static async getUserDetail(userId: string): Promise<any> {
    try {
      // 獲取基本用戶資訊
      const userQuery = `
        SELECT u.*, 
               hp.name as helper_name,
               hp.age, hp.nationality, hp.languages, hp.skills, 
               hp.years_of_experience, hp.verification_status,
               ep.preferences as employer_preferences
        FROM users u
        LEFT JOIN helper_profiles hp ON u.id = hp.user_id
        LEFT JOIN employer_profiles ep ON u.id = ep.user_id
        WHERE u.id = $1
      `;
      const userResult: QueryResult = await db.query(userQuery, [userId]);
      
      if (userResult.rows.length === 0) {
        throw new Error('用戶不存在');
      }

      const user = userResult.rows[0];

      // 獲取訂閱資訊
      const subscriptionQuery = `
        SELECT us.*, p.amount
        FROM user_subscriptions us
        LEFT JOIN payments p ON us.id = p.subscription_id
        WHERE us.user_id = $1
        ORDER BY us.created_at DESC
        LIMIT 1
      `;
      const subscriptionResult: QueryResult = await db.query(subscriptionQuery, [userId]);

      // 獲取活動統計
      const activityQuery = `
        SELECT 
          (SELECT COUNT(*) FROM messages WHERE sender_id = $1) as messages_sent,
          (SELECT COUNT(*) FROM messages WHERE receiver_id = $1) as messages_received,
          (SELECT COUNT(*) FROM contact_unlocks WHERE employer_id = $1) as searches_performed,
          (SELECT MAX(last_login_at) FROM users WHERE id = $1) as last_activity
      `;
      const activityResult: QueryResult = await db.query(activityQuery, [userId]);

      return {
        id: user.id,
        phoneNumber: user.phone_number,
        userType: user.user_type,
        isVerified: user.is_verified,
        createdAt: user.created_at,
        lastLoginAt: user.last_login_at,
        profile: user.user_type === 'helper' ? {
          name: user.helper_name,
          age: user.age,
          nationality: user.nationality,
          languages: user.languages,
          skills: user.skills,
          yearsOfExperience: user.years_of_experience,
          verificationStatus: user.verification_status
        } : {
          preferences: user.employer_preferences
        },
        subscription: subscriptionResult.rows.length > 0 ? {
          id: subscriptionResult.rows[0].id,
          planType: subscriptionResult.rows[0].plan_type,
          status: subscriptionResult.rows[0].status,
          startDate: subscriptionResult.rows[0].start_date,
          endDate: subscriptionResult.rows[0].end_date,
          amount: subscriptionResult.rows[0].amount
        } : null,
        activity: activityResult.rows.length > 0 ? {
          messagesSent: parseInt(activityResult.rows[0].messages_sent || '0'),
          messagesReceived: parseInt(activityResult.rows[0].messages_received || '0'),
          searchesPerformed: parseInt(activityResult.rows[0].searches_performed || '0'),
          profileViews: 0, // 模擬數據
          lastActivity: activityResult.rows[0].last_activity
        } : null
      };
    } catch (error: any) {
      console.error('Error fetching user detail:', error);
      throw new Error('無法獲取用戶詳細資訊');
    }
  }

  /**
   * 更新用戶狀態
   */
  static async updateUserStatus(userId: string, action: 'verify' | 'suspend' | 'activate'): Promise<void> {
    try {
      let updateQuery = '';
      let values: any[] = [userId];

      switch (action) {
        case 'verify':
          updateQuery = 'UPDATE users SET is_verified = true WHERE id = $1';
          break;
        case 'suspend':
          updateQuery = 'UPDATE users SET is_active = false WHERE id = $1';
          break;
        case 'activate':
          updateQuery = 'UPDATE users SET is_active = true WHERE id = $1';
          break;
        default:
          throw new Error('無效的操作');
      }

      await db.query(updateQuery, values);
    } catch (error: any) {
      console.error('Error updating user status:', error);
      throw new Error('無法更新用戶狀態');
    }
  }

  /**
   * 獲取待審核內容列表
   */
  static async getContentModerationList(options: {
    page?: number;
    limit?: number;
    type?: 'profile' | 'document' | 'photo' | 'message';
    status?: 'pending' | 'approved' | 'rejected';
  } = {}): Promise<{
    items: any[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const page = options.page || 1;
    const limit = options.limit || 20;
    const offset = (page - 1) * limit;

    try {
      // 模擬待審核內容數據
      // 實際應該從專門的審核表中獲取
      const items = [];
      const mockTypes = ['profile', 'document', 'photo'];
      
      for (let i = 0; i < Math.min(limit, 15); i++) {
        const type = mockTypes[Math.floor(Math.random() * mockTypes.length)];
        items.push({
          id: `moderation_${i}`,
          type,
          userId: `user_${Math.floor(Math.random() * 1000)}`,
          userName: `用戶${Math.floor(Math.random() * 1000)}`,
          content: this.getMockContentByType(type),
          status: options.status || 'pending',
          submittedAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
          reviewedAt: null,
          reviewedBy: null,
          reason: null
        });
      }

      return {
        items,
        total: 50, // 模擬總數
        page,
        totalPages: Math.ceil(50 / limit)
      };
    } catch (error: any) {
      console.error('Error fetching content moderation list:', error);
      throw new Error('無法獲取待審核內容列表');
    }
  }

  /**
   * 獲取模擬內容
   */
  private static getMockContentByType(type: string): any {
    switch (type) {
      case 'profile':
        return {
          name: '張小美',
          nationality: '印尼',
          experience: '3年家務經驗'
        };
      case 'document':
        return {
          documentType: '身份證',
          fileName: 'id_card.jpg',
          ocrResult: '身份證號碼: A123456789'
        };
      case 'photo':
        return {
          fileName: 'profile_photo.jpg',
          uploadedAt: new Date()
        };
      default:
        return {};
    }
  }

  /**
   * 審核內容
   */
  static async moderateContent(itemId: string, action: 'approve' | 'reject', reason?: string): Promise<void> {
    try {
      // 這裡應該更新審核狀態到資料庫
      // 目前只是模擬操作
      console.log(`Content ${itemId} ${action}ed with reason: ${reason}`);
      
      // 實際實作應該：
      // 1. 更新審核記錄狀態
      // 2. 如果是檔案審核，更新用戶的驗證狀態
      // 3. 發送通知給用戶
      
    } catch (error: any) {
      console.error('Error moderating content:', error);
      throw new Error('無法審核內容');
    }
  }

  /**
   * 獲取客服詢問列表
   */
  static async getCustomerInquiries(options: {
    page?: number;
    limit?: number;
    status?: 'open' | 'in_progress' | 'resolved';
    priority?: 'low' | 'medium' | 'high';
  } = {}): Promise<{
    inquiries: any[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const page = options.page || 1;
    const limit = options.limit || 20;

    try {
      // 模擬客服詢問數據
      const inquiries = [];
      const subjects = ['無法登入', '訂閱問題', '檔案審核', '技術問題', '付款問題'];
      const statuses = ['open', 'in_progress', 'resolved'];
      const priorities = ['low', 'medium', 'high'];
      
      for (let i = 0; i < Math.min(limit, 10); i++) {
        inquiries.push({
          id: `inquiry_${i}`,
          userId: `user_${Math.floor(Math.random() * 1000)}`,
          userName: `用戶${Math.floor(Math.random() * 1000)}`,
          subject: subjects[Math.floor(Math.random() * subjects.length)],
          message: '這是一個客服詢問的詳細內容...',
          status: options.status || statuses[Math.floor(Math.random() * statuses.length)],
          priority: options.priority || priorities[Math.floor(Math.random() * priorities.length)],
          createdAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
          updatedAt: new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000),
          assignedTo: Math.random() > 0.5 ? 'admin_1' : null
        });
      }

      return {
        inquiries,
        total: 25, // 模擬總數
        page,
        totalPages: Math.ceil(25 / limit)
      };
    } catch (error: any) {
      console.error('Error fetching customer inquiries:', error);
      throw new Error('無法獲取客服詢問列表');
    }
  }

  /**
   * 回覆客服詢問
   */
  static async replyToInquiry(inquiryId: string, message: string, adminId: string): Promise<void> {
    try {
      // 這裡應該：
      // 1. 將回覆儲存到資料庫
      // 2. 更新詢問狀態為 'in_progress'
      // 3. 發送通知給用戶
      console.log(`Admin ${adminId} replied to inquiry ${inquiryId}: ${message}`);
      
    } catch (error: any) {
      console.error('Error replying to inquiry:', error);
      throw new Error('無法回覆客服詢問');
    }
  }

  /**
   * 更新詢問狀態
   */
  static async updateInquiryStatus(inquiryId: string, status: 'open' | 'in_progress' | 'resolved'): Promise<void> {
    try {
      // 這裡應該更新詢問狀態到資料庫
      console.log(`Inquiry ${inquiryId} status updated to ${status}`);
      
    } catch (error: any) {
      console.error('Error updating inquiry status:', error);
      throw new Error('無法更新詢問狀態');
    }
  }
}