import ContactUnlockModel, { ContactUnlockRecord } from '../models/ContactUnlock';
import { SubscriptionModel } from '../models/Subscription';
import { logger } from '../utils/logger';
import { BusinessMetrics } from '../utils/monitoring';
import { ValidationError, NotFoundError, ConflictError } from '../utils/errors';

export interface ContactInfo {
  phoneNumber?: string;
  email?: string;
  whatsappNumber?: string;
  isUnlocked: boolean;
  unlockedAt?: Date;
  subscriptionEndDate?: Date;
}

export interface UnlockStats {
  totalUnlocks: number;
  activeUnlocks: number;
  unlocksByMethod: Record<string, number>;
  remainingUnlocks?: number;
}

export class ContactUnlockService {
  /**
   * 解鎖外傭聯繫方式
   */
  static async unlockContact(
    employerId: string,
    helperId: string,
    contactMethod: 'phone' | 'email' | 'whatsapp' = 'phone'
  ): Promise<{
    success: boolean;
    unlockRecord?: ContactUnlockRecord;
    contactInfo?: ContactInfo;
    message: string;
  }> {
    try {
      // 檢查僱主是否有有效訂閱
      const activeSubscription = await SubscriptionModel.getUserActiveSubscription(employerId);
      
      if (!activeSubscription) {
        return {
          success: false,
          message: '您需要有效的訂閱才能解鎖聯繫方式'
        };
      }

      // 檢查是否已經解鎖過
      const isAlreadyUnlocked = await ContactUnlockModel.isContactUnlocked(employerId, helperId);
      
      if (isAlreadyUnlocked) {
        const contactInfo = await ContactUnlockModel.getHelperContactInfo(employerId, helperId);
        return {
          success: true,
          contactInfo: {
            ...contactInfo,
            subscriptionEndDate: activeSubscription.endDate
          },
          message: '聯繫方式已解鎖'
        };
      }

      // 解鎖聯繫方式
      const unlockRecord = await ContactUnlockModel.unlockContact({
        employerId,
        helperId,
        subscriptionId: activeSubscription.id,
        contactMethod
      });

      // 獲取聯繫方式資訊
      const contactInfo = await ContactUnlockModel.getHelperContactInfo(employerId, helperId);

      // 記錄業務指標
      BusinessMetrics.recordEvent('contact_unlocked');
      BusinessMetrics.recordEvent(`contact_unlocked_${contactMethod}`);

      logger.info('Contact unlocked successfully', {
        employerId,
        helperId,
        contactMethod,
        subscriptionId: activeSubscription.id,
        unlockRecordId: unlockRecord.id
      });

      return {
        success: true,
        unlockRecord,
        contactInfo: {
          ...contactInfo,
          unlockedAt: unlockRecord.unlockedAt,
          subscriptionEndDate: activeSubscription.endDate
        },
        message: '聯繫方式解鎖成功'
      };

    } catch (error: any) {
      logger.error('Failed to unlock contact', error, {
        employerId,
        helperId,
        contactMethod
      });

      if (error instanceof ValidationError) {
        return {
          success: false,
          message: error.message
        };
      }

      return {
        success: false,
        message: '解鎖聯繫方式失敗'
      };
    }
  }

  /**
   * 獲取外傭聯繫方式（僅限已解鎖）
   */
  static async getHelperContactInfo(
    employerId: string,
    helperId: string
  ): Promise<ContactInfo> {
    try {
      const contactInfo = await ContactUnlockModel.getHelperContactInfo(employerId, helperId);
      
      if (contactInfo.isUnlocked) {
        // 獲取訂閱到期時間
        const activeSubscription = await SubscriptionModel.getUserActiveSubscription(employerId);
        
        return {
          ...contactInfo,
          subscriptionEndDate: activeSubscription?.endDate
        };
      }

      return contactInfo;

    } catch (error: any) {
      logger.error('Failed to get helper contact info', error, {
        employerId,
        helperId
      });

      return {
        isUnlocked: false
      };
    }
  }

  /**
   * 檢查聯繫方式是否已解鎖
   */
  static async isContactUnlocked(employerId: string, helperId: string): Promise<boolean> {
    try {
      return await ContactUnlockModel.isContactUnlocked(employerId, helperId);
    } catch (error: any) {
      logger.error('Failed to check contact unlock status', error, {
        employerId,
        helperId
      });
      return false;
    }
  }

  /**
   * 獲取僱主已解鎖的聯繫方式列表
   */
  static async getUnlockedContacts(
    employerId: string,
    limit: number = 50,
    offset: number = 0
  ): Promise<{
    contacts: ContactUnlockRecord[];
    total: number;
    hasMore: boolean;
  }> {
    try {
      const contacts = await ContactUnlockModel.getUnlockedContacts(employerId, limit + 1);
      
      const hasMore = contacts.length > limit;
      const actualContacts = hasMore ? contacts.slice(0, limit) : contacts;

      // 獲取總數
      const stats = await ContactUnlockModel.getUnlockStats(employerId);

      return {
        contacts: actualContacts,
        total: stats.activeUnlocks,
        hasMore
      };

    } catch (error: any) {
      logger.error('Failed to get unlocked contacts', error, {
        employerId,
        limit,
        offset
      });

      return {
        contacts: [],
        total: 0,
        hasMore: false
      };
    }
  }

  /**
   * 獲取解鎖統計
   */
  static async getUnlockStats(employerId: string): Promise<UnlockStats> {
    try {
      const stats = await ContactUnlockModel.getUnlockStats(employerId);
      
      // 計算剩餘解鎖次數（如果有限制）
      const activeSubscription = await SubscriptionModel.getUserActiveSubscription(employerId);
      let remainingUnlocks: number | undefined;

      if (activeSubscription) {
        // 假設每個訂閱方案都有無限次解鎖，但可以根據需求調整
        remainingUnlocks = undefined; // 無限制
      }

      return {
        ...stats,
        remainingUnlocks
      };

    } catch (error: any) {
      logger.error('Failed to get unlock stats', error, { employerId });
      
      return {
        totalUnlocks: 0,
        activeUnlocks: 0,
        unlocksByMethod: {}
      };
    }
  }

  /**
   * 處理訂閱到期，停用相關的聯繫方式解鎖
   */
  static async handleSubscriptionExpiry(): Promise<{
    deactivatedCount: number;
    affectedEmployers: string[];
  }> {
    try {
      // 停用過期訂閱的解鎖記錄
      const deactivatedCount = await ContactUnlockModel.deactivateExpiredUnlocks();

      // 獲取受影響的僱主列表（用於發送通知）
      const affectedEmployersQuery = `
        SELECT DISTINCT cur.employer_id
        FROM contact_unlock_records cur
        JOIN user_subscriptions us ON cur.subscription_id = us.id
        WHERE cur.is_active = false 
          AND cur.updated_at >= NOW() - INTERVAL '1 hour'
          AND (us.status != 'active' OR us.end_date <= NOW())
      `;

      const { db } = await import('../config/database');
      const result = await db.query(affectedEmployersQuery);
      const affectedEmployers = result.rows.map((row: any) => row.employer_id);

      // 記錄業務指標
      if (deactivatedCount > 0) {
        BusinessMetrics.recordEvent('contact_unlocks_expired', deactivatedCount);
      }

      logger.info('Processed subscription expiry for contact unlocks', {
        deactivatedCount,
        affectedEmployersCount: affectedEmployers.length
      });

      return {
        deactivatedCount,
        affectedEmployers
      };

    } catch (error: any) {
      logger.error('Failed to handle subscription expiry', error);
      
      return {
        deactivatedCount: 0,
        affectedEmployers: []
      };
    }
  }

  /**
   * 發送續費提醒給即將到期的訂閱用戶
   */
  static async sendRenewalReminders(): Promise<{
    remindersSent: number;
    errors: number;
  }> {
    try {
      // 獲取即將到期的訂閱（3天內）
      const expiringSubscriptions = await SubscriptionModel.getExpiringSubscriptions(3);
      
      let remindersSent = 0;
      let errors = 0;

      for (const subscription of expiringSubscriptions) {
        try {
          // 檢查該用戶是否有解鎖的聯繫方式
          const unlockStats = await ContactUnlockModel.getUnlockStats(subscription.userId);
          
          if (unlockStats.activeUnlocks > 0) {
            // 發送續費提醒（這裡可以整合推播通知或郵件服務）
            await this.sendRenewalNotification(subscription.userId, {
              subscriptionEndDate: subscription.endDate,
              activeUnlocks: unlockStats.activeUnlocks,
              daysRemaining: Math.ceil((subscription.endDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
            });

            remindersSent++;
            
            // 記錄業務指標
            BusinessMetrics.recordEvent('renewal_reminder_sent');
          }

        } catch (error: any) {
          logger.error('Failed to send renewal reminder', error, {
            userId: subscription.userId,
            subscriptionId: subscription.id
          });
          errors++;
        }
      }

      logger.info('Renewal reminders processing completed', {
        totalSubscriptions: expiringSubscriptions.length,
        remindersSent,
        errors
      });

      return {
        remindersSent,
        errors
      };

    } catch (error: any) {
      logger.error('Failed to send renewal reminders', error);
      
      return {
        remindersSent: 0,
        errors: 1
      };
    }
  }

  /**
   * 發送續費通知（可以整合推播通知或郵件服務）
   */
  private static async sendRenewalNotification(
    userId: string,
    notificationData: {
      subscriptionEndDate: Date;
      activeUnlocks: number;
      daysRemaining: number;
    }
  ): Promise<void> {
    // 這裡可以整合實際的通知服務
    logger.info('Renewal notification sent', {
      userId,
      ...notificationData,
      category: 'renewal_reminder'
    });

    // 可以在這裡添加：
    // - 推播通知
    // - 郵件通知
    // - 站內訊息
    // - WhatsApp 通知等
  }

  /**
   * 批量檢查多個外傭的解鎖狀態
   */
  static async checkMultipleUnlockStatus(
    employerId: string,
    helperIds: string[]
  ): Promise<Record<string, boolean>> {
    try {
      const results: Record<string, boolean> = {};

      // 批量查詢以提高效能
      const { db } = await import('../config/database');
      const query = `
        SELECT DISTINCT cur.helper_id
        FROM contact_unlock_records cur
        JOIN user_subscriptions us ON cur.subscription_id = us.id
        WHERE cur.employer_id = $1 
          AND cur.helper_id = ANY($2)
          AND cur.is_active = true
          AND us.status = 'active' 
          AND us.end_date > NOW()
      `;

      const result = await db.query(query, [employerId, helperIds]);
      const unlockedHelperIds = new Set(result.rows.map((row: any) => row.helper_id));

      // 設定所有查詢的外傭的解鎖狀態
      for (const helperId of helperIds) {
        results[helperId] = unlockedHelperIds.has(helperId);
      }

      return results;

    } catch (error: any) {
      logger.error('Failed to check multiple unlock status', error, {
        employerId,
        helperIdsCount: helperIds.length
      });

      // 返回所有為 false 的結果
      const results: Record<string, boolean> = {};
      for (const helperId of helperIds) {
        results[helperId] = false;
      }
      return results;
    }
  }
}

export default ContactUnlockService;