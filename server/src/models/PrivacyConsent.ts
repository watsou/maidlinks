import { db } from '../config/database';
import { QueryResult } from 'pg';
import { ValidationError } from '../utils/validation';

export interface PrivacyConsent {
  id: string;
  userId: string;
  consentType: 'location_tracking' | 'personality_analysis' | 'data_analytics';
  isGranted: boolean;
  grantedAt?: Date;
  revokedAt?: Date;
  policyVersion: string;
  createdAt: Date;
  updatedAt: Date;
}

export class PrivacyConsentModel {
  /**
   * 設定用戶隱私同意
   */
  static async setConsent(consentData: {
    userId: string;
    consentType: PrivacyConsent['consentType'];
    isGranted: boolean;
    policyVersion?: string;
  }): Promise<PrivacyConsent> {
    const query = `
      INSERT INTO privacy_consents (
        user_id, consent_type, is_granted, granted_at, revoked_at, policy_version
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (user_id, consent_type)
      DO UPDATE SET 
        is_granted = $3,
        granted_at = CASE WHEN $3 = true THEN NOW() ELSE privacy_consents.granted_at END,
        revoked_at = CASE WHEN $3 = false THEN NOW() ELSE NULL END,
        policy_version = $6,
        updated_at = NOW()
      RETURNING *
    `;
    
    const now = new Date();
    const values = [
      consentData.userId,
      consentData.consentType,
      consentData.isGranted,
      consentData.isGranted ? now : null,
      consentData.isGranted ? null : now,
      consentData.policyVersion || '1.0'
    ];

    const result: QueryResult = await db.query(query, values);
    return this.mapRowToConsent(result.rows[0]);
  }

  /**
   * 獲取用戶的隱私同意狀態
   */
  static async getUserConsents(userId: string): Promise<PrivacyConsent[]> {
    const query = `
      SELECT * FROM privacy_consents 
      WHERE user_id = $1 
      ORDER BY consent_type
    `;
    
    const result: QueryResult = await db.query(query, [userId]);
    return result.rows.map(row => this.mapRowToConsent(row));
  }

  /**
   * 檢查特定同意是否已授予
   */
  static async hasConsent(
    userId: string, 
    consentType: PrivacyConsent['consentType']
  ): Promise<boolean> {
    const query = `
      SELECT is_granted 
      FROM privacy_consents 
      WHERE user_id = $1 AND consent_type = $2
    `;
    
    const result: QueryResult = await db.query(query, [userId, consentType]);
    
    if (result.rows.length === 0) {
      return false; // 預設為未同意
    }
    
    return result.rows[0].is_granted;
  }

  /**
   * 撤銷所有同意
   */
  static async revokeAllConsents(userId: string): Promise<number> {
    const query = `
      UPDATE privacy_consents 
      SET is_granted = false, revoked_at = NOW(), updated_at = NOW()
      WHERE user_id = $1 AND is_granted = true
    `;
    
    const result: QueryResult = await db.query(query, [userId]);
    return result.rowCount;
  }

  /**
   * 映射資料庫行到 PrivacyConsent 物件
   */
  private static mapRowToConsent(row: any): PrivacyConsent {
    return {
      id: row.id,
      userId: row.user_id,
      consentType: row.consent_type,
      isGranted: row.is_granted,
      grantedAt: row.granted_at ? new Date(row.granted_at) : undefined,
      revokedAt: row.revoked_at ? new Date(row.revoked_at) : undefined,
      policyVersion: row.policy_version,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at)
    };
  }
}

export default PrivacyConsentModel;