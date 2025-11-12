"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VerificationCodeModel = void 0;
const database_1 = require("../config/database");
class VerificationCodeModel {
    // 建立新的驗證碼
    static async create(phoneNumber, code, expiresAt) {
        // 先清除該電話號碼的舊驗證碼
        await this.clearExpiredCodes(phoneNumber);
        const query = `
      INSERT INTO verification_codes (phone_number, code, expires_at)
      VALUES ($1, $2, $3)
      RETURNING id, phone_number, code, expires_at, used_at, attempts, created_at
    `;
        const result = await database_1.db.query(query, [phoneNumber, code, expiresAt]);
        const row = result.rows[0];
        return {
            id: row.id,
            phoneNumber: row.phone_number,
            code: row.code,
            expiresAt: row.expires_at,
            usedAt: row.used_at,
            attempts: row.attempts,
            createdAt: row.created_at
        };
    }
    // 驗證驗證碼
    static async verify(phoneNumber, code) {
        const query = `
      SELECT id, code, expires_at, used_at, attempts
      FROM verification_codes
      WHERE phone_number = $1 AND used_at IS NULL
      ORDER BY created_at DESC
      LIMIT 1
    `;
        const result = await database_1.db.query(query, [phoneNumber]);
        if (result.rows.length === 0) {
            return {
                isValid: false,
                isExpired: true,
                attempts: 0,
                maxAttemptsReached: false
            };
        }
        const row = result.rows[0];
        const now = new Date();
        const isExpired = now > new Date(row.expires_at);
        const attempts = row.attempts + 1;
        const maxAttemptsReached = attempts >= 5; // 最多嘗試 5 次
        // 更新嘗試次數
        await database_1.db.query('UPDATE verification_codes SET attempts = $1 WHERE id = $2', [attempts, row.id]);
        if (isExpired) {
            return {
                isValid: false,
                isExpired: true,
                attempts,
                maxAttemptsReached
            };
        }
        if (maxAttemptsReached) {
            return {
                isValid: false,
                isExpired: false,
                attempts,
                maxAttemptsReached: true
            };
        }
        const isValid = row.code === code;
        if (isValid) {
            // 標記為已使用
            await database_1.db.query('UPDATE verification_codes SET used_at = NOW() WHERE id = $1', [row.id]);
        }
        return {
            isValid,
            isExpired: false,
            attempts,
            maxAttemptsReached: false
        };
    }
    // 檢查是否可以發送新的驗證碼
    static async canSendNewCode(phoneNumber) {
        const query = `
      SELECT created_at, attempts
      FROM verification_codes
      WHERE phone_number = $1
      ORDER BY created_at DESC
      LIMIT 1
    `;
        const result = await database_1.db.query(query, [phoneNumber]);
        if (result.rows.length === 0) {
            return { canSend: true, waitTime: 0 };
        }
        const row = result.rows[0];
        const lastCreated = new Date(row.created_at);
        const now = new Date();
        const timeDiff = (now.getTime() - lastCreated.getTime()) / 1000; // 秒數
        // 1 分鐘內只能發送一次
        const minInterval = 60;
        if (timeDiff < minInterval) {
            return {
                canSend: false,
                waitTime: Math.ceil(minInterval - timeDiff),
                reason: 'Too frequent requests'
            };
        }
        // 檢查今日發送次數限制
        const todayQuery = `
      SELECT COUNT(*) as count
      FROM verification_codes
      WHERE phone_number = $1 AND created_at >= CURRENT_DATE
    `;
        const todayResult = await database_1.db.query(todayQuery, [phoneNumber]);
        const todayCount = parseInt(todayResult.rows[0].count);
        if (todayCount >= 10) { // 每日最多 10 次
            return {
                canSend: false,
                waitTime: 0,
                reason: 'Daily limit exceeded'
            };
        }
        return { canSend: true, waitTime: 0 };
    }
    // 清除過期的驗證碼
    static async clearExpiredCodes(phoneNumber) {
        let query = `
      DELETE FROM verification_codes
      WHERE expires_at < NOW() OR used_at IS NOT NULL
    `;
        const values = [];
        if (phoneNumber) {
            query += ' AND phone_number = $1';
            values.push(phoneNumber);
        }
        const result = await database_1.db.query(query, values);
        return result.rowCount || 0;
    }
    // 生成 6 位數驗證碼
    static generateCode() {
        return Math.floor(100000 + Math.random() * 900000).toString();
    }
    // 獲取驗證碼統計
    static async getStats() {
        const query = `
      SELECT 
        COUNT(*) as total_codes,
        COUNT(CASE WHEN used_at IS NOT NULL THEN 1 END) as used_codes,
        COUNT(CASE WHEN expires_at < NOW() AND used_at IS NULL THEN 1 END) as expired_codes
      FROM verification_codes
      WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'
    `;
        const result = await database_1.db.query(query);
        const row = result.rows[0];
        const totalCodes = parseInt(row.total_codes);
        const usedCodes = parseInt(row.used_codes);
        const expiredCodes = parseInt(row.expired_codes);
        const successRate = totalCodes > 0 ? (usedCodes / totalCodes) * 100 : 0;
        return {
            totalCodes,
            usedCodes,
            expiredCodes,
            successRate: Math.round(successRate * 100) / 100
        };
    }
}
exports.VerificationCodeModel = VerificationCodeModel;
//# sourceMappingURL=VerificationCode.js.map