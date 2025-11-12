"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HelperProfileModel = void 0;
const database_1 = require("../config/database");
const validation_1 = require("../utils/validation");
class HelperProfileModel {
    // 建立外傭檔案
    static async create(profileData) {
        // 驗證輸入資料
        (0, validation_1.validate)(validation_1.helperProfileSchema, profileData);
        if (!profileData.userId) {
            throw new validation_1.ValidationError('驗證失敗', [
                { field: 'userId', message: '用戶 ID 不能為空' }
            ]);
        }
        const query = `
      INSERT INTO helper_profiles (
        user_id, name, age, nationality, languages, years_of_experience,
        skills, bio, hourly_rate, availability
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;
        const values = [
            profileData.userId,
            profileData.name,
            profileData.age || null,
            profileData.nationality || null,
            profileData.languages || [],
            profileData.yearsOfExperience || 0,
            profileData.skills || [],
            profileData.bio || null,
            profileData.hourlyRate || null,
            profileData.availability || null
        ];
        const result = await database_1.db.query(query, values);
        const row = result.rows[0];
        return this.mapRowToProfile(row);
    }
    // 根據用戶 ID 查找檔案
    static async findByUserId(userId) {
        const query = `
      SELECT hp.*, 
             COALESCE(
               json_agg(
                 json_build_object(
                   'id', jh.id,
                   'employer', jh.employer,
                   'position', jh.position,
                   'responsibilities', jh.responsibilities,
                   'startDate', jh.start_date,
                   'endDate', jh.end_date,
                   'duration', jh.duration_months || ' months'
                 )
                 ORDER BY jh.start_date DESC
               ) FILTER (WHERE jh.id IS NOT NULL),
               '[]'
             ) as job_histories,
             COALESCE(
               json_agg(
                 json_build_object(
                   'id', p.id,
                   'url', p.url,
                   'filename', p.filename,
                   'uploadedAt', p.uploaded_at,
                   'isProfilePhoto', p.is_profile_photo
                 )
                 ORDER BY p.is_profile_photo DESC, p.uploaded_at DESC
               ) FILTER (WHERE p.id IS NOT NULL),
               '[]'
             ) as photos,
             COALESCE(
               json_agg(
                 json_build_object(
                   'id', d.id,
                   'type', d.document_type,
                   'url', d.url,
                   'filename', d.filename,
                   'ocrData', d.ocr_data,
                   'verificationStatus', d.verification_status,
                   'uploadedAt', d.uploaded_at
                 )
                 ORDER BY d.uploaded_at DESC
               ) FILTER (WHERE d.id IS NOT NULL),
               '[]'
             ) as documents
      FROM helper_profiles hp
      LEFT JOIN job_histories jh ON hp.user_id = jh.helper_id
      LEFT JOIN photos p ON hp.user_id = p.user_id
      LEFT JOIN documents d ON hp.user_id = d.user_id
      WHERE hp.user_id = $1
      GROUP BY hp.user_id
    `;
        const result = await database_1.db.query(query, [userId]);
        if (result.rows.length === 0) {
            return null;
        }
        return this.mapRowToProfile(result.rows[0]);
    }
    // 搜尋外傭檔案
    static async search(criteria) {
        let whereClause = 'WHERE 1=1';
        const values = [];
        let paramIndex = 1;
        if (criteria.nationality && criteria.nationality.length > 0) {
            whereClause += ` AND hp.nationality = ANY($${paramIndex++})`;
            values.push(criteria.nationality);
        }
        if (criteria.ageRange) {
            whereClause += ` AND hp.age BETWEEN $${paramIndex++} AND $${paramIndex++}`;
            values.push(criteria.ageRange.min, criteria.ageRange.max);
        }
        if (criteria.experienceLevel) {
            let minExp = 0, maxExp = 100;
            switch (criteria.experienceLevel) {
                case 'beginner':
                    maxExp = 2;
                    break;
                case 'intermediate':
                    minExp = 2;
                    maxExp = 5;
                    break;
                case 'experienced':
                    minExp = 5;
                    break;
            }
            whereClause += ` AND hp.years_of_experience BETWEEN $${paramIndex++} AND $${paramIndex++}`;
            values.push(minExp, maxExp);
        }
        if (criteria.skills && criteria.skills.length > 0) {
            whereClause += ` AND hp.skills && $${paramIndex++}`;
            values.push(criteria.skills);
        }
        if (criteria.languages && criteria.languages.length > 0) {
            whereClause += ` AND hp.languages && $${paramIndex++}`;
            values.push(criteria.languages);
        }
        if (criteria.minReplyRate !== undefined) {
            whereClause += ` AND hp.reply_rate >= $${paramIndex++}`;
            values.push(criteria.minReplyRate);
        }
        const limit = criteria.limit || 20;
        const offset = criteria.offset || 0;
        const query = `
      SELECT hp.*,
             COALESCE(
               json_agg(
                 json_build_object(
                   'id', p.id,
                   'url', p.url,
                   'filename', p.filename,
                   'uploadedAt', p.uploaded_at,
                   'isProfilePhoto', p.is_profile_photo
                 )
                 ORDER BY p.is_profile_photo DESC, p.uploaded_at DESC
               ) FILTER (WHERE p.id IS NOT NULL),
               '[]'
             ) as photos
      FROM helper_profiles hp
      LEFT JOIN photos p ON hp.user_id = p.user_id
      ${whereClause}
      GROUP BY hp.user_id
      ORDER BY hp.reply_rate DESC, hp.years_of_experience DESC, hp.created_at DESC
      LIMIT $${paramIndex++} OFFSET $${paramIndex++}
    `;
        values.push(limit, offset);
        const result = await database_1.db.query(query, values);
        return result.rows.map(row => this.mapRowToProfile(row));
    }
    // 更新檔案
    static async update(userId, updates) {
        const setClause = [];
        const values = [];
        let paramIndex = 1;
        if (updates.personalInfo?.name !== undefined) {
            setClause.push(`name = $${paramIndex++}`);
            values.push(updates.personalInfo.name);
        }
        if (updates.personalInfo?.age !== undefined) {
            setClause.push(`age = $${paramIndex++}`);
            values.push(updates.personalInfo.age);
        }
        if (updates.personalInfo?.nationality !== undefined) {
            setClause.push(`nationality = $${paramIndex++}`);
            values.push(updates.personalInfo.nationality);
        }
        if (updates.personalInfo?.languages !== undefined) {
            setClause.push(`languages = $${paramIndex++}`);
            values.push(updates.personalInfo.languages);
        }
        if (updates.workExperience?.yearsOfExperience !== undefined) {
            setClause.push(`years_of_experience = $${paramIndex++}`);
            values.push(updates.workExperience.yearsOfExperience);
        }
        if (updates.workExperience?.skills !== undefined) {
            setClause.push(`skills = $${paramIndex++}`);
            values.push(updates.workExperience.skills);
        }
        if (updates.replyRate !== undefined) {
            setClause.push(`reply_rate = $${paramIndex++}`);
            values.push(updates.replyRate);
        }
        if (updates.verificationStatus !== undefined) {
            setClause.push(`verification_status = $${paramIndex++}`);
            values.push(JSON.stringify(updates.verificationStatus));
        }
        if (setClause.length === 0) {
            return this.findByUserId(userId);
        }
        values.push(userId);
        const query = `
      UPDATE helper_profiles
      SET ${setClause.join(', ')}, updated_at = NOW()
      WHERE user_id = $${paramIndex}
      RETURNING *
    `;
        const result = await database_1.db.query(query, values);
        if (result.rows.length === 0) {
            return null;
        }
        return this.mapRowToProfile(result.rows[0]);
    }
    // 更新回覆率
    static async updateReplyRate(userId, replyRate) {
        const query = `
      UPDATE helper_profiles
      SET reply_rate = $1, updated_at = NOW()
      WHERE user_id = $2
    `;
        await database_1.db.query(query, [replyRate, userId]);
    }
    // 刪除檔案
    static async delete(userId) {
        const query = `DELETE FROM helper_profiles WHERE user_id = $1`;
        const result = await database_1.db.query(query, [userId]);
        return result.rowCount > 0;
    }
    // 獲取熱門外傭
    static async getFeatured(limit = 10) {
        const query = `
      SELECT hp.*,
             COALESCE(
               json_agg(
                 json_build_object(
                   'id', p.id,
                   'url', p.url,
                   'filename', p.filename,
                   'uploadedAt', p.uploaded_at,
                   'isProfilePhoto', p.is_profile_photo
                 )
                 ORDER BY p.is_profile_photo DESC, p.uploaded_at DESC
               ) FILTER (WHERE p.id IS NOT NULL),
               '[]'
             ) as photos
      FROM helper_profiles hp
      LEFT JOIN photos p ON hp.user_id = p.user_id
      WHERE hp.verification_status->>'identity' = 'true'
      GROUP BY hp.user_id
      ORDER BY hp.reply_rate DESC, hp.years_of_experience DESC
      LIMIT $1
    `;
        const result = await database_1.db.query(query, [limit]);
        return result.rows.map(row => this.mapRowToProfile(row));
    }
    // 計算檔案完整度
    static calculateProfileCompleteness(profile) {
        let completedFields = 0;
        let totalFields = 10;
        // 基本資訊檢查
        if (profile.personalInfo.name)
            completedFields++;
        if (profile.personalInfo.age)
            completedFields++;
        if (profile.personalInfo.nationality)
            completedFields++;
        if (profile.personalInfo.languages.length > 0)
            completedFields++;
        // 工作經驗檢查
        if (profile.workExperience.yearsOfExperience > 0)
            completedFields++;
        if (profile.workExperience.skills.length > 0)
            completedFields++;
        if (profile.workExperience.previousJobs.length > 0)
            completedFields++;
        // 照片和文件檢查
        if (profile.photos.length > 0)
            completedFields++;
        if (profile.documents.length > 0)
            completedFields++;
        // 驗證狀態檢查
        const verificationCount = Object.values(profile.verificationStatus).filter(Boolean).length;
        if (verificationCount > 0)
            completedFields++;
        return Math.round((completedFields / totalFields) * 100);
    }
    // 檢查檔案是否存在
    static async exists(userId) {
        if (!userId)
            return false;
        const query = `SELECT 1 FROM helper_profiles WHERE user_id = $1 LIMIT 1`;
        const result = await database_1.db.query(query, [userId]);
        return result.rows.length > 0;
    }
    // 序列化檔案資料（移除敏感資訊）
    static serialize(profile, includePrivateInfo = false) {
        const serialized = {
            userId: profile.userId,
            personalInfo: {
                name: profile.personalInfo.name,
                nationality: profile.personalInfo.nationality,
                languages: profile.personalInfo.languages
            },
            workExperience: {
                yearsOfExperience: profile.workExperience.yearsOfExperience,
                skills: profile.workExperience.skills
            },
            photos: profile.photos,
            replyRate: profile.replyRate,
            verificationStatus: profile.verificationStatus
        };
        if (includePrivateInfo) {
            serialized.personalInfo.age = profile.personalInfo.age;
            serialized.workExperience.previousJobs = profile.workExperience.previousJobs;
            serialized.documents = profile.documents;
        }
        return serialized;
    }
    // 將資料庫行映射到檔案物件
    static mapRowToProfile(row) {
        return {
            userId: row.user_id,
            personalInfo: {
                name: row.name,
                age: row.age,
                nationality: row.nationality,
                languages: row.languages || []
            },
            workExperience: {
                yearsOfExperience: row.years_of_experience || 0,
                skills: row.skills || [],
                previousJobs: row.job_histories || []
            },
            photos: row.photos || [],
            documents: row.documents || [],
            replyRate: parseFloat(row.reply_rate) || 0,
            verificationStatus: typeof row.verification_status === 'string'
                ? JSON.parse(row.verification_status)
                : row.verification_status || {
                    identity: false,
                    workExperience: false,
                    references: false,
                    backgroundCheck: false
                }
        };
    }
    // 驗證檔案資料完整性
    static validateProfileData(profileData) {
        if (profileData.personalInfo) {
            (0, validation_1.validate)(validation_1.helperProfileSchema, {
                name: profileData.personalInfo.name,
                age: profileData.personalInfo.age,
                nationality: profileData.personalInfo.nationality,
                languages: profileData.personalInfo.languages,
                yearsOfExperience: profileData.workExperience?.yearsOfExperience,
                skills: profileData.workExperience?.skills
            });
        }
    }
}
exports.HelperProfileModel = HelperProfileModel;
//# sourceMappingURL=HelperProfile.js.map