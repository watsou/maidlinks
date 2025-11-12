"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ContactUnlockModel = void 0;
const database_1 = require("../config/database");
const validation_1 = require("../utils/validation");
class ContactUnlockModel {
    /**
     * 解鎖外傭聯繫方式
     */
    static async unlockContact(unlockData) {
        // 驗證僱主是否有有效訂閱
        const subscriptionCheck = await database_1.db.query(`
      SELECT id, status, end_date 
      FROM user_subscriptions 
      WHERE id = $1 AND user_id = $2 AND status = 'active' AND end_date > NOW()
    `, [unlockData.subscriptionId, unlockData.employerId]);
        if (subscriptionCheck.rows.length === 0) {
            throw new validation_1.ValidationError('解鎖失敗', [
                { field: 'subscription', message: '無有效訂閱或訂閱已過期' }
            ]);
        }
        // 檢查是否已經解鎖過
        const existingUnlock = await database_1.db.query(`
      SELECT id FROM contact_unlock_records 
      WHERE employer_id = $1 AND helper_id = $2 AND subscription_id = $3
    `, [unlockData.employerId, unlockData.helperId, unlockData.subscriptionId]);
        if (existingUnlock.rows.length > 0) {
            // 如果已存在，返回現有記錄
            return this.getById(existingUnlock.rows[0].id);
        }
        const query = `
      INSERT INTO contact_unlock_records (
        employer_id, helper_id, subscription_id, contact_method
      )
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
        const values = [
            unlockData.employerId,
            unlockData.helperId,
            unlockData.subscriptionId,
            unlockData.contactMethod || 'phone'
        ];
        const result = await database_1.db.query(query, values);
        return this.mapRowToUnlockRecord(result.rows[0]);
    }
    /**
     * 檢查僱主是否已解鎖特定外傭的聯繫方式
     */
    static async isContactUnlocked(employerId, helperId) {
        const query = `
      SELECT cur.id 
      FROM contact_unlock_records cur
      JOIN user_subscriptions us ON cur.subscription_id = us.id
      WHERE cur.employer_id = $1 
        AND cur.helper_id = $2 
        AND cur.is_active = true
        AND us.status = 'active' 
        AND us.end_date > NOW()
      LIMIT 1
    `;
        const result = await database_1.db.query(query, [employerId, helperId]);
        return result.rows.length > 0;
    }
    /**
     * 獲取僱主已解鎖的聯繫方式列表
     */
    static async getUnlockedContacts(employerId, limit = 50) {
        const query = `
      SELECT cur.*, hp.name as helper_name, u.phone_number as helper_phone
      FROM contact_unlock_records cur
      JOIN user_subscriptions us ON cur.subscription_id = us.id
      JOIN helper_profiles hp ON cur.helper_id = hp.user_id
      JOIN users u ON cur.helper_id = u.id
      WHERE cur.employer_id = $1 
        AND cur.is_active = true
        AND us.status = 'active' 
        AND us.end_date > NOW()
      ORDER BY cur.unlocked_at DESC
      LIMIT $2
    `;
        const result = await database_1.db.query(query, [employerId, limit]);
        return result.rows.map(row => this.mapRowToUnlockRecord(row));
    }
    /**
     * 獲取外傭的聯繫方式（僅限已解鎖的僱主）
     */
    static async getHelperContactInfo(employerId, helperId) {
        const isUnlocked = await this.isContactUnlocked(employerId, helperId);
        if (!isUnlocked) {
            return { isUnlocked: false };
        }
        const query = `
      SELECT phone_number, email 
      FROM users 
      WHERE id = $1
    `;
        const result = await database_1.db.query(query, [helperId]);
        if (result.rows.length === 0) {
            return { isUnlocked: false };
        }
        const user = result.rows[0];
        return {
            phoneNumber: user.phone_number,
            email: user.email,
            isUnlocked: true
        };
    }
    /**
     * 獲取解鎖統計
     */
    static async getUnlockStats(employerId) {
        let query = `
      SELECT 
        COUNT(*) as total_unlocks,
        COUNT(CASE WHEN cur.is_active = true AND us.status = 'active' AND us.end_date > NOW() THEN 1 END) as active_unlocks,
        cur.contact_method,
        COUNT(*) OVER (PARTITION BY cur.contact_method) as method_count
      FROM contact_unlock_records cur
      JOIN user_subscriptions us ON cur.subscription_id = us.id
    `;
        const values = [];
        if (employerId) {
            query += ` WHERE cur.employer_id = $1`;
            values.push(employerId);
        }
        query += ` GROUP BY cur.contact_method`;
        const result = await database_1.db.query(query, values);
        const stats = {
            totalUnlocks: 0,
            activeUnlocks: 0,
            unlocksByMethod: {}
        };
        result.rows.forEach(row => {
            stats.totalUnlocks = parseInt(row.total_unlocks);
            stats.activeUnlocks = parseInt(row.active_unlocks);
            stats.unlocksByMethod[row.contact_method] = parseInt(row.method_count);
        });
        return stats;
    }
    /**
     * 根據 ID 獲取解鎖記錄
     */
    static async getById(id) {
        const query = `SELECT * FROM contact_unlock_records WHERE id = $1`;
        const result = await database_1.db.query(query, [id]);
        if (result.rows.length === 0) {
            throw new Error('解鎖記錄不存在');
        }
        return this.mapRowToUnlockRecord(result.rows[0]);
    }
    /**
     * 停用解鎖記錄（當訂閱過期時）
     */
    static async deactivateExpiredUnlocks() {
        const query = `
      UPDATE contact_unlock_records 
      SET is_active = false
      WHERE id IN (
        SELECT cur.id 
        FROM contact_unlock_records cur
        JOIN user_subscriptions us ON cur.subscription_id = us.id
        WHERE cur.is_active = true 
          AND (us.status != 'active' OR us.end_date <= NOW())
      )
    `;
        const result = await database_1.db.query(query);
        return result.rowCount;
    }
    /**
     * 映射資料庫行到 ContactUnlockRecord 物件
     */
    static mapRowToUnlockRecord(row) {
        return {
            id: row.id,
            employerId: row.employer_id,
            helperId: row.helper_id,
            subscriptionId: row.subscription_id,
            contactMethod: row.contact_method,
            unlockedAt: new Date(row.unlocked_at),
            isActive: row.is_active,
            createdAt: new Date(row.created_at)
        };
    }
}
exports.ContactUnlockModel = ContactUnlockModel;
exports.default = ContactUnlockModel;
//# sourceMappingURL=ContactUnlock.js.map