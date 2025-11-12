"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PersonalityAssessmentModel = void 0;
const database_1 = require("../config/database");
const validation_1 = require("../utils/validation");
class PersonalityAssessmentModel {
    /**
     * 創建性格評估
     */
    static async create(assessmentData) {
        if (!assessmentData.userId) {
            throw new validation_1.ValidationError('驗證失敗', [
                { field: 'userId', message: '用戶 ID 不能為空' }
            ]);
        }
        // 先將之前的評估設為非活躍
        await this.deactivatePreviousAssessments(assessmentData.userId, assessmentData.assessmentType);
        const query = `
      INSERT INTO personality_assessments (
        user_id, assessment_type, personality_type, traits, compatibility_scores
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
        const values = [
            assessmentData.userId,
            assessmentData.assessmentType,
            assessmentData.personalityType || null,
            JSON.stringify(assessmentData.traits || {}),
            JSON.stringify(assessmentData.compatibilityScores || {})
        ];
        const result = await database_1.db.query(query, values);
        return this.mapRowToAssessment(result.rows[0]);
    }
    /**
     * 根據用戶 ID 獲取最新的性格評估
     */
    static async getLatestByUserId(userId, assessmentType) {
        let query = `
      SELECT * FROM personality_assessments 
      WHERE user_id = $1 AND is_active = true
    `;
        const values = [userId];
        if (assessmentType) {
            query += ` AND assessment_type = $2`;
            values.push(assessmentType);
        }
        query += ` ORDER BY assessment_date DESC LIMIT 1`;
        const result = await database_1.db.query(query, values);
        if (result.rows.length === 0) {
            return null;
        }
        return this.mapRowToAssessment(result.rows[0]);
    }
    /**
     * 獲取用戶所有性格評估歷史
     */
    static async getHistoryByUserId(userId) {
        const query = `
      SELECT * FROM personality_assessments 
      WHERE user_id = $1 
      ORDER BY assessment_date DESC
    `;
        const result = await database_1.db.query(query, [userId]);
        return result.rows.map(row => this.mapRowToAssessment(row));
    }
    /**
     * 更新性格評估
     */
    static async update(id, updates) {
        const setClause = [];
        const values = [];
        let paramIndex = 1;
        if (updates.personalityType !== undefined) {
            setClause.push(`personality_type = $${paramIndex++}`);
            values.push(updates.personalityType);
        }
        if (updates.traits !== undefined) {
            setClause.push(`traits = $${paramIndex++}`);
            values.push(JSON.stringify(updates.traits));
        }
        if (updates.compatibilityScores !== undefined) {
            setClause.push(`compatibility_scores = $${paramIndex++}`);
            values.push(JSON.stringify(updates.compatibilityScores));
        }
        if (updates.isActive !== undefined) {
            setClause.push(`is_active = $${paramIndex++}`);
            values.push(updates.isActive);
        }
        if (setClause.length === 0) {
            return this.getById(id);
        }
        values.push(id);
        const query = `
      UPDATE personality_assessments
      SET ${setClause.join(', ')}, updated_at = NOW()
      WHERE id = $${paramIndex}
      RETURNING *
    `;
        const result = await database_1.db.query(query, values);
        if (result.rows.length === 0) {
            return null;
        }
        return this.mapRowToAssessment(result.rows[0]);
    }
    /**
     * 根據 ID 獲取性格評估
     */
    static async getById(id) {
        const query = `SELECT * FROM personality_assessments WHERE id = $1`;
        const result = await database_1.db.query(query, [id]);
        if (result.rows.length === 0) {
            return null;
        }
        return this.mapRowToAssessment(result.rows[0]);
    }
    /**
     * 計算兩個性格類型的相容性
     */
    static async getCompatibilityScore(type1, type2) {
        const query = `
      SELECT compatibility_score 
      FROM personality_compatibility_rules 
      WHERE (personality_type_1 = $1 AND personality_type_2 = $2)
         OR (personality_type_1 = $2 AND personality_type_2 = $1)
      LIMIT 1
    `;
        const result = await database_1.db.query(query, [type1, type2]);
        if (result.rows.length === 0) {
            return 0.5; // 預設中等相容性
        }
        return parseFloat(result.rows[0].compatibility_score);
    }
    /**
     * 獲取性格相容性規則和建議
     */
    static async getCompatibilityRule(type1, type2) {
        const query = `
      SELECT * 
      FROM personality_compatibility_rules 
      WHERE (personality_type_1 = $1 AND personality_type_2 = $2)
         OR (personality_type_1 = $2 AND personality_type_2 = $1)
      LIMIT 1
    `;
        const result = await database_1.db.query(query, [type1, type2]);
        if (result.rows.length === 0) {
            return null;
        }
        return this.mapRowToCompatibilityRule(result.rows[0]);
    }
    /**
     * 獲取所有相容性規則
     */
    static async getAllCompatibilityRules() {
        const query = `SELECT * FROM personality_compatibility_rules ORDER BY compatibility_score DESC`;
        const result = await database_1.db.query(query);
        return result.rows.map(row => this.mapRowToCompatibilityRule(row));
    }
    /**
     * 創建相容性規則
     */
    static async createCompatibilityRule(ruleData) {
        const query = `
      INSERT INTO personality_compatibility_rules (
        personality_type_1, personality_type_2, compatibility_score, 
        compatibility_description, working_tips
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
        const values = [
            ruleData.personalityType1,
            ruleData.personalityType2,
            ruleData.compatibilityScore,
            ruleData.compatibilityDescription,
            ruleData.workingTips
        ];
        const result = await database_1.db.query(query, values);
        return this.mapRowToCompatibilityRule(result.rows[0]);
    }
    /**
     * 將之前的評估設為非活躍
     */
    static async deactivatePreviousAssessments(userId, assessmentType) {
        const query = `
      UPDATE personality_assessments 
      SET is_active = false, updated_at = NOW()
      WHERE user_id = $1 AND assessment_type = $2 AND is_active = true
    `;
        await database_1.db.query(query, [userId, assessmentType]);
    }
    /**
     * 映射資料庫行到 PersonalityAssessment 物件
     */
    static mapRowToAssessment(row) {
        return {
            id: row.id,
            userId: row.user_id,
            assessmentType: row.assessment_type,
            personalityType: row.personality_type,
            traits: typeof row.traits === 'string' ? JSON.parse(row.traits) : row.traits,
            compatibilityScores: typeof row.compatibility_scores === 'string'
                ? JSON.parse(row.compatibility_scores)
                : row.compatibility_scores,
            assessmentDate: new Date(row.assessment_date),
            isActive: row.is_active,
            createdAt: new Date(row.created_at),
            updatedAt: new Date(row.updated_at)
        };
    }
    /**
     * 映射資料庫行到 PersonalityCompatibilityRule 物件
     */
    static mapRowToCompatibilityRule(row) {
        return {
            id: row.id,
            personalityType1: row.personality_type_1,
            personalityType2: row.personality_type_2,
            compatibilityScore: parseFloat(row.compatibility_score),
            compatibilityDescription: row.compatibility_description,
            workingTips: row.working_tips,
            createdAt: new Date(row.created_at)
        };
    }
}
exports.PersonalityAssessmentModel = PersonalityAssessmentModel;
exports.default = PersonalityAssessmentModel;
//# sourceMappingURL=PersonalityAssessment.js.map