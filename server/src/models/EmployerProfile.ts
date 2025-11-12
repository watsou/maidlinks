import { db } from '../config/database';
import { EmployerProfile as EmployerProfileType, ContactRecord } from '@shared/types';
import { QueryResult } from 'pg';
import { validate, employerPreferencesSchema, ValidationError } from '../utils/validation';

export class EmployerProfileModel {
  // 建立僱主檔案
  static async create(profileData: {
    userId: string;
    companyName?: string;
    contactPerson?: string;
    address?: string;
    preferences?: EmployerProfileType['preferences'];
  }): Promise<EmployerProfileType> {
    if (!profileData.userId) {
      throw new ValidationError('驗證失敗', [
        { field: 'userId', message: '用戶 ID 不能為空' }
      ]);
    }

    // 驗證偏好設定
    if (profileData.preferences) {
      validate(employerPreferencesSchema, profileData.preferences);
    }
    const query = `
      INSERT INTO employer_profiles (
        user_id, company_name, contact_person, address, preferences
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    
    const values = [
      profileData.userId,
      profileData.companyName || null,
      profileData.contactPerson || null,
      profileData.address || null,
      JSON.stringify(profileData.preferences || {})
    ];
    
    const result: QueryResult = await db.query(query, values);
    const row = result.rows[0];
    
    return this.mapRowToProfile(row);
  }

  // 根據用戶 ID 查找檔案
  static async findByUserId(userId: string): Promise<EmployerProfileType | null> {
    const query = `
      SELECT ep.*,
             COALESCE(
               json_agg(
                 json_build_object(
                   'helperId', cr.helper_id,
                   'contactedAt', cr.contacted_at,
                   'status', cr.status
                 )
                 ORDER BY cr.contacted_at DESC
               ) FILTER (WHERE cr.id IS NOT NULL),
               '[]'
             ) as contact_history
      FROM employer_profiles ep
      LEFT JOIN contact_records cr ON ep.user_id = cr.employer_id
      WHERE ep.user_id = $1
      GROUP BY ep.user_id
    `;
    
    const result: QueryResult = await db.query(query, [userId]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return this.mapRowToProfile(result.rows[0]);
  }

  // 更新檔案
  static async update(userId: string, updates: Partial<EmployerProfileType>): Promise<EmployerProfileType | null> {
    const setClause = [];
    const values = [];
    let paramIndex = 1;

    if (updates.preferences !== undefined) {
      setClause.push(`preferences = $${paramIndex++}`);
      values.push(JSON.stringify(updates.preferences));
    }

    if (setClause.length === 0) {
      return this.findByUserId(userId);
    }

    values.push(userId);
    
    const query = `
      UPDATE employer_profiles
      SET ${setClause.join(', ')}, updated_at = NOW()
      WHERE user_id = $${paramIndex}
      RETURNING *
    `;
    
    const result: QueryResult = await db.query(query, values);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return this.mapRowToProfile(result.rows[0]);
  }

  // 新增聯繫記錄
  static async addContactRecord(employerId: string, helperId: string): Promise<ContactRecord> {
    const query = `
      INSERT INTO contact_records (employer_id, helper_id, status)
      VALUES ($1, $2, 'contacted')
      ON CONFLICT (employer_id, helper_id)
      DO UPDATE SET updated_at = NOW()
      RETURNING helper_id, contacted_at, status
    `;
    
    const result: QueryResult = await db.query(query, [employerId, helperId]);
    const row = result.rows[0];
    
    return {
      helperId: row.helper_id,
      contactedAt: row.contacted_at,
      status: row.status
    };
  }

  // 更新聯繫記錄狀態
  static async updateContactStatus(
    employerId: string, 
    helperId: string, 
    status: 'contacted' | 'replied' | 'hired' | 'declined'
  ): Promise<boolean> {
    const query = `
      UPDATE contact_records
      SET status = $1, updated_at = NOW()
      WHERE employer_id = $2 AND helper_id = $3
    `;
    
    const result: QueryResult = await db.query(query, [status, employerId, helperId]);
    return result.rowCount > 0;
  }

  // 獲取聯繫記錄
  static async getContactHistory(employerId: string, limit: number = 50): Promise<ContactRecord[]> {
    const query = `
      SELECT cr.helper_id, cr.contacted_at, cr.status, cr.updated_at,
             hp.name as helper_name,
             p.url as helper_photo
      FROM contact_records cr
      JOIN helper_profiles hp ON cr.helper_id = hp.user_id
      LEFT JOIN photos p ON hp.user_id = p.user_id AND p.is_profile_photo = true
      WHERE cr.employer_id = $1
      ORDER BY cr.updated_at DESC
      LIMIT $2
    `;
    
    const result: QueryResult = await db.query(query, [employerId, limit]);
    
    return result.rows.map(row => ({
      helperId: row.helper_id,
      contactedAt: row.contacted_at,
      status: row.status
    }));
  }

  // 刪除檔案
  static async delete(userId: string): Promise<boolean> {
    const query = `DELETE FROM employer_profiles WHERE user_id = $1`;
    const result: QueryResult = await db.query(query, [userId]);
    return result.rowCount > 0;
  }

  // 獲取僱主統計
  static async getStats(employerId: string): Promise<{
    totalContacts: number;
    pendingReplies: number;
    hiredHelpers: number;
    activeConversations: number;
  }> {
    const query = `
      SELECT 
        COUNT(*) as total_contacts,
        COUNT(CASE WHEN status = 'contacted' THEN 1 END) as pending_replies,
        COUNT(CASE WHEN status = 'hired' THEN 1 END) as hired_helpers,
        COUNT(CASE WHEN status IN ('replied', 'contacted') THEN 1 END) as active_conversations
      FROM contact_records
      WHERE employer_id = $1
    `;
    
    const result: QueryResult = await db.query(query, [employerId]);
    const row = result.rows[0];
    
    return {
      totalContacts: parseInt(row.total_contacts),
      pendingReplies: parseInt(row.pending_replies),
      hiredHelpers: parseInt(row.hired_helpers),
      activeConversations: parseInt(row.active_conversations)
    };
  }

  // 檢查檔案是否存在
  static async exists(userId: string): Promise<boolean> {
    if (!userId) return false;

    const query = `SELECT 1 FROM employer_profiles WHERE user_id = $1 LIMIT 1`;
    const result: QueryResult = await db.query(query, [userId]);
    return result.rows.length > 0;
  }

  // 序列化檔案資料
  static serialize(profile: EmployerProfileType): Partial<EmployerProfileType> {
    return {
      userId: profile.userId,
      preferences: profile.preferences,
      contactHistory: profile.contactHistory.slice(0, 10) // 只返回最近 10 筆聯繫記錄
    };
  }

  // 將資料庫行映射到檔案物件
  private static mapRowToProfile(row: any): EmployerProfileType {
    return {
      userId: row.user_id,
      preferences: typeof row.preferences === 'string' 
        ? JSON.parse(row.preferences)
        : row.preferences || {
            requiredSkills: [],
            experienceLevel: 'intermediate' as const,
            languages: []
          },
      contactHistory: row.contact_history || []
    };
  }

  // 驗證檔案資料完整性
  static validateProfileData(profileData: Partial<EmployerProfileType>): void {
    if (profileData.preferences) {
      validate(employerPreferencesSchema, profileData.preferences);
    }
  }
}