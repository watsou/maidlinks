"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserModel = void 0;
const database_1 = require("../config/database");
const validation_1 = require("../utils/validation");
class UserModel {
    // 建立新用戶
    static async create(userData) {
        // 驗證輸入資料
        if (userData.phoneNumber) {
            (0, validation_1.validate)(validation_1.phoneNumberSchema, userData.phoneNumber);
        }
        (0, validation_1.validate)(validation_1.userTypeSchema, userData.userType);
        if (!userData.phoneNumber && !userData.facebookId && !userData.email) {
            throw new validation_1.ValidationError('驗證失敗', [
                { field: 'phoneNumber', message: '電話號碼、Facebook ID 或 email 至少需要提供一個' }
            ]);
        }
        const query = `
      INSERT INTO users (phone_number, user_type, facebook_id, email, is_verified)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, phone_number, user_type, facebook_id, email, is_verified, created_at, updated_at, last_login_at
    `;
        const values = [
            userData.phoneNumber || null,
            userData.userType,
            userData.facebookId || null,
            userData.email || null,
            userData.isVerified || false
        ];
        try {
            const result = await database_1.db.query(query, values);
            const row = result.rows[0];
            return this.mapRowToUser(row);
        }
        catch (error) {
            if (error.code === '23505') { // 唯一約束違反
                if (error.constraint?.includes('phone_number')) {
                    throw new validation_1.ValidationError('驗證失敗', [
                        { field: 'phoneNumber', message: '此電話號碼已被註冊' }
                    ]);
                }
                if (error.constraint?.includes('facebook_id')) {
                    throw new validation_1.ValidationError('驗證失敗', [
                        { field: 'facebookId', message: '此 Facebook 帳戶已被註冊' }
                    ]);
                }
                if (error.constraint?.includes('email')) {
                    throw new validation_1.ValidationError('驗證失敗', [
                        { field: 'email', message: '此 email 已被註冊' }
                    ]);
                }
            }
            throw error;
        }
    }
    // 根據電話號碼查找用戶
    static async findByPhoneNumber(phoneNumber) {
        (0, validation_1.validate)(validation_1.phoneNumberSchema, phoneNumber);
        const query = `
      SELECT id, phone_number, user_type, facebook_id, email, is_verified, created_at, updated_at, last_login_at
      FROM users
      WHERE phone_number = $1
    `;
        const result = await database_1.db.query(query, [phoneNumber]);
        if (result.rows.length === 0) {
            return null;
        }
        return this.mapRowToUser(result.rows[0]);
    }
    // 根據 Facebook ID 查找用戶
    static async findByFacebookId(facebookId) {
        if (!facebookId) {
            throw new validation_1.ValidationError('驗證失敗', [
                { field: 'facebookId', message: 'Facebook ID 不能為空' }
            ]);
        }
        const query = `
      SELECT id, phone_number, user_type, facebook_id, email, is_verified, created_at, updated_at, last_login_at
      FROM users
      WHERE facebook_id = $1
    `;
        const result = await database_1.db.query(query, [facebookId]);
        if (result.rows.length === 0) {
            return null;
        }
        return this.mapRowToUser(result.rows[0]);
    }
    // 根據 email 查找用戶
    static async findByEmail(email) {
        if (!email) {
            throw new validation_1.ValidationError('驗證失敗', [
                { field: 'email', message: 'Email 不能為空' }
            ]);
        }
        const query = `
      SELECT id, phone_number, user_type, facebook_id, email, is_verified, created_at, updated_at, last_login_at
      FROM users
      WHERE email = $1
    `;
        const result = await database_1.db.query(query, [email]);
        if (result.rows.length === 0) {
            return null;
        }
        return this.mapRowToUser(result.rows[0]);
    }
    // 根據 ID 查找用戶
    static async findById(id) {
        if (!id) {
            throw new validation_1.ValidationError('驗證失敗', [
                { field: 'id', message: '用戶 ID 不能為空' }
            ]);
        }
        const query = `
      SELECT id, phone_number, user_type, facebook_id, email, is_verified, created_at, updated_at, last_login_at
      FROM users
      WHERE id = $1
    `;
        const result = await database_1.db.query(query, [id]);
        if (result.rows.length === 0) {
            return null;
        }
        return this.mapRowToUser(result.rows[0]);
    }
    // 更新用戶資訊
    static async update(id, updates) {
        if (!id) {
            throw new validation_1.ValidationError('驗證失敗', [
                { field: 'id', message: '用戶 ID 不能為空' }
            ]);
        }
        // 驗證更新資料
        if (updates.phoneNumber) {
            (0, validation_1.validate)(validation_1.phoneNumberSchema, updates.phoneNumber);
        }
        const setClause = [];
        const values = [];
        let paramIndex = 1;
        if (updates.phoneNumber !== undefined) {
            setClause.push(`phone_number = $${paramIndex++}`);
            values.push(updates.phoneNumber);
        }
        if (updates.isVerified !== undefined) {
            setClause.push(`is_verified = $${paramIndex++}`);
            values.push(updates.isVerified);
        }
        if (updates.lastLoginAt !== undefined) {
            setClause.push(`last_login_at = $${paramIndex++}`);
            values.push(updates.lastLoginAt);
        }
        if (updates.facebookId !== undefined) {
            setClause.push(`facebook_id = $${paramIndex++}`);
            values.push(updates.facebookId);
        }
        if (updates.email !== undefined) {
            setClause.push(`email = $${paramIndex++}`);
            values.push(updates.email);
        }
        if (setClause.length === 0) {
            return this.findById(id);
        }
        values.push(id);
        const query = `
      UPDATE users
      SET ${setClause.join(', ')}, updated_at = NOW()
      WHERE id = $${paramIndex}
      RETURNING id, phone_number, user_type, facebook_id, email, is_verified, created_at, updated_at, last_login_at
    `;
        try {
            const result = await database_1.db.query(query, values);
            if (result.rows.length === 0) {
                return null;
            }
            return this.mapRowToUser(result.rows[0]);
        }
        catch (error) {
            if (error.code === '23505' && error.constraint?.includes('phone_number')) {
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'phoneNumber', message: '此電話號碼已被其他用戶使用' }
                ]);
            }
            throw error;
        }
    }
    // 更新最後登入時間
    static async updateLastLogin(id) {
        if (!id) {
            throw new validation_1.ValidationError('驗證失敗', [
                { field: 'id', message: '用戶 ID 不能為空' }
            ]);
        }
        const query = `
      UPDATE users
      SET last_login_at = NOW(), updated_at = NOW()
      WHERE id = $1
    `;
        await database_1.db.query(query, [id]);
    }
    // 驗證用戶
    static async verify(id) {
        if (!id) {
            throw new validation_1.ValidationError('驗證失敗', [
                { field: 'id', message: '用戶 ID 不能為空' }
            ]);
        }
        const query = `
      UPDATE users
      SET is_verified = true, updated_at = NOW()
      WHERE id = $1
    `;
        const result = await database_1.db.query(query, [id]);
        return result.rowCount > 0;
    }
    // 刪除用戶
    static async delete(id) {
        if (!id) {
            throw new validation_1.ValidationError('驗證失敗', [
                { field: 'id', message: '用戶 ID 不能為空' }
            ]);
        }
        const query = `DELETE FROM users WHERE id = $1`;
        const result = await database_1.db.query(query, [id]);
        return result.rowCount > 0;
    }
    // 獲取用戶統計
    static async getStats() {
        const query = `
      SELECT 
        COUNT(*) as total_users,
        COUNT(CASE WHEN user_type = 'employer' THEN 1 END) as employers,
        COUNT(CASE WHEN user_type = 'helper' THEN 1 END) as helpers,
        COUNT(CASE WHEN is_verified = true THEN 1 END) as verified_users
      FROM users
    `;
        const result = await database_1.db.query(query);
        const row = result.rows[0];
        return {
            totalUsers: parseInt(row.total_users),
            employers: parseInt(row.employers),
            helpers: parseInt(row.helpers),
            verifiedUsers: parseInt(row.verified_users)
        };
    }
    // 檢查用戶是否存在
    static async exists(id) {
        if (!id)
            return false;
        const query = `SELECT 1 FROM users WHERE id = $1 LIMIT 1`;
        const result = await database_1.db.query(query, [id]);
        return result.rows.length > 0;
    }
    // 序列化用戶資料（移除敏感資訊）
    static serialize(user) {
        const { lastLoginAt, ...serializedUser } = user;
        return serializedUser;
    }
    // 將資料庫行映射到用戶物件
    static mapRowToUser(row) {
        return {
            id: row.id,
            phoneNumber: row.phone_number,
            userType: row.user_type,
            facebookId: row.facebook_id,
            email: row.email,
            isVerified: row.is_verified,
            createdAt: new Date(row.created_at),
            lastLoginAt: row.last_login_at ? new Date(row.last_login_at) : new Date()
        };
    }
    // 驗證用戶資料完整性
    static validateUserData(userData) {
        if (userData.phoneNumber) {
            (0, validation_1.validate)(validation_1.phoneNumberSchema, userData.phoneNumber);
        }
        if (userData.userType) {
            (0, validation_1.validate)(validation_1.userTypeSchema, userData.userType);
        }
    }
}
exports.UserModel = UserModel;
//# sourceMappingURL=User.js.map