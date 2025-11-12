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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ContactUnlockService = void 0;
const ContactUnlock_1 = __importDefault(require("../models/ContactUnlock"));
const Subscription_1 = require("../models/Subscription");
const logger_1 = require("../utils/logger");
const monitoring_1 = require("../utils/monitoring");
const errors_1 = require("../utils/errors");
class ContactUnlockService {
    /**
     * 解鎖外傭聯繫方式
     */
    static async unlockContact(employerId, helperId, contactMethod = 'phone') {
        try {
            // 檢查僱主是否有有效訂閱
            const activeSubscription = await Subscription_1.SubscriptionModel.getUserActiveSubscription(employerId);
            if (!activeSubscription) {
                return {
                    success: false,
                    message: '您需要有效的訂閱才能解鎖聯繫方式'
                };
            }
            // 檢查是否已經解鎖過
            const isAlreadyUnlocked = await ContactUnlock_1.default.isContactUnlocked(employerId, helperId);
            if (isAlreadyUnlocked) {
                const contactInfo = await ContactUnlock_1.default.getHelperContactInfo(employerId, helperId);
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
            const unlockRecord = await ContactUnlock_1.default.unlockContact({
                employerId,
                helperId,
                subscriptionId: activeSubscription.id,
                contactMethod
            });
            // 獲取聯繫方式資訊
            const contactInfo = await ContactUnlock_1.default.getHelperContactInfo(employerId, helperId);
            // 記錄業務指標
            monitoring_1.BusinessMetrics.recordEvent('contact_unlocked');
            monitoring_1.BusinessMetrics.recordEvent(`contact_unlocked_${contactMethod}`);
            logger_1.logger.info('Contact unlocked successfully', {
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
        }
        catch (error) {
            logger_1.logger.error('Failed to unlock contact', error, {
                employerId,
                helperId,
                contactMethod
            });
            if (error instanceof errors_1.ValidationError) {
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
    static async getHelperContactInfo(employerId, helperId) {
        try {
            const contactInfo = await ContactUnlock_1.default.getHelperContactInfo(employerId, helperId);
            if (contactInfo.isUnlocked) {
                // 獲取訂閱到期時間
                const activeSubscription = await Subscription_1.SubscriptionModel.getUserActiveSubscription(employerId);
                return {
                    ...contactInfo,
                    subscriptionEndDate: activeSubscription?.endDate
                };
            }
            return contactInfo;
        }
        catch (error) {
            logger_1.logger.error('Failed to get helper contact info', error, {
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
    static async isContactUnlocked(employerId, helperId) {
        try {
            return await ContactUnlock_1.default.isContactUnlocked(employerId, helperId);
        }
        catch (error) {
            logger_1.logger.error('Failed to check contact unlock status', error, {
                employerId,
                helperId
            });
            return false;
        }
    }
    /**
     * 獲取僱主已解鎖的聯繫方式列表
     */
    static async getUnlockedContacts(employerId, limit = 50, offset = 0) {
        try {
            const contacts = await ContactUnlock_1.default.getUnlockedContacts(employerId, limit + 1);
            const hasMore = contacts.length > limit;
            const actualContacts = hasMore ? contacts.slice(0, limit) : contacts;
            // 獲取總數
            const stats = await ContactUnlock_1.default.getUnlockStats(employerId);
            return {
                contacts: actualContacts,
                total: stats.activeUnlocks,
                hasMore
            };
        }
        catch (error) {
            logger_1.logger.error('Failed to get unlocked contacts', error, {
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
    static async getUnlockStats(employerId) {
        try {
            const stats = await ContactUnlock_1.default.getUnlockStats(employerId);
            // 計算剩餘解鎖次數（如果有限制）
            const activeSubscription = await Subscription_1.SubscriptionModel.getUserActiveSubscription(employerId);
            let remainingUnlocks;
            if (activeSubscription) {
                // 假設每個訂閱方案都有無限次解鎖，但可以根據需求調整
                remainingUnlocks = undefined; // 無限制
            }
            return {
                ...stats,
                remainingUnlocks
            };
        }
        catch (error) {
            logger_1.logger.error('Failed to get unlock stats', error, { employerId });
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
    static async handleSubscriptionExpiry() {
        try {
            // 停用過期訂閱的解鎖記錄
            const deactivatedCount = await ContactUnlock_1.default.deactivateExpiredUnlocks();
            // 獲取受影響的僱主列表（用於發送通知）
            const affectedEmployersQuery = `
        SELECT DISTINCT cur.employer_id
        FROM contact_unlock_records cur
        JOIN user_subscriptions us ON cur.subscription_id = us.id
        WHERE cur.is_active = false 
          AND cur.updated_at >= NOW() - INTERVAL '1 hour'
          AND (us.status != 'active' OR us.end_date <= NOW())
      `;
            const { db } = await Promise.resolve().then(() => __importStar(require('../config/database')));
            const result = await db.query(affectedEmployersQuery);
            const affectedEmployers = result.rows.map((row) => row.employer_id);
            // 記錄業務指標
            if (deactivatedCount > 0) {
                monitoring_1.BusinessMetrics.recordEvent('contact_unlocks_expired', deactivatedCount);
            }
            logger_1.logger.info('Processed subscription expiry for contact unlocks', {
                deactivatedCount,
                affectedEmployersCount: affectedEmployers.length
            });
            return {
                deactivatedCount,
                affectedEmployers
            };
        }
        catch (error) {
            logger_1.logger.error('Failed to handle subscription expiry', error);
            return {
                deactivatedCount: 0,
                affectedEmployers: []
            };
        }
    }
    /**
     * 發送續費提醒給即將到期的訂閱用戶
     */
    static async sendRenewalReminders() {
        try {
            // 獲取即將到期的訂閱（3天內）
            const expiringSubscriptions = await Subscription_1.SubscriptionModel.getExpiringSubscriptions(3);
            let remindersSent = 0;
            let errors = 0;
            for (const subscription of expiringSubscriptions) {
                try {
                    // 檢查該用戶是否有解鎖的聯繫方式
                    const unlockStats = await ContactUnlock_1.default.getUnlockStats(subscription.userId);
                    if (unlockStats.activeUnlocks > 0) {
                        // 發送續費提醒（這裡可以整合推播通知或郵件服務）
                        await this.sendRenewalNotification(subscription.userId, {
                            subscriptionEndDate: subscription.endDate,
                            activeUnlocks: unlockStats.activeUnlocks,
                            daysRemaining: Math.ceil((subscription.endDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                        });
                        remindersSent++;
                        // 記錄業務指標
                        monitoring_1.BusinessMetrics.recordEvent('renewal_reminder_sent');
                    }
                }
                catch (error) {
                    logger_1.logger.error('Failed to send renewal reminder', error, {
                        userId: subscription.userId,
                        subscriptionId: subscription.id
                    });
                    errors++;
                }
            }
            logger_1.logger.info('Renewal reminders processing completed', {
                totalSubscriptions: expiringSubscriptions.length,
                remindersSent,
                errors
            });
            return {
                remindersSent,
                errors
            };
        }
        catch (error) {
            logger_1.logger.error('Failed to send renewal reminders', error);
            return {
                remindersSent: 0,
                errors: 1
            };
        }
    }
    /**
     * 發送續費通知（可以整合推播通知或郵件服務）
     */
    static async sendRenewalNotification(userId, notificationData) {
        // 這裡可以整合實際的通知服務
        logger_1.logger.info('Renewal notification sent', {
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
    static async checkMultipleUnlockStatus(employerId, helperIds) {
        try {
            const results = {};
            // 批量查詢以提高效能
            const { db } = await Promise.resolve().then(() => __importStar(require('../config/database')));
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
            const unlockedHelperIds = new Set(result.rows.map((row) => row.helper_id));
            // 設定所有查詢的外傭的解鎖狀態
            for (const helperId of helperIds) {
                results[helperId] = unlockedHelperIds.has(helperId);
            }
            return results;
        }
        catch (error) {
            logger_1.logger.error('Failed to check multiple unlock status', error, {
                employerId,
                helperIdsCount: helperIds.length
            });
            // 返回所有為 false 的結果
            const results = {};
            for (const helperId of helperIds) {
                results[helperId] = false;
            }
            return results;
        }
    }
}
exports.ContactUnlockService = ContactUnlockService;
exports.default = ContactUnlockService;
//# sourceMappingURL=ContactUnlockService.js.map