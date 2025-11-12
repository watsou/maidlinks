import { db } from '../config/database';
import { QueryResult } from 'pg';
import { ValidationError } from '../utils/validation';

export interface SupportedLanguage {
  id: string;
  languageCode: string;
  languageName: string;
  nativeName: string;
  isDefault: boolean;
  isActive: boolean;
  createdAt: Date;
}

export interface MultilingualContent {
  id: string;
  contentKey: string;
  contentType: 'label' | 'option' | 'message' | 'description' | 'help_text';
  languageCode: string;
  contentValue: string;
  contextInfo?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserLanguagePreference {
  userId: string;
  preferredLanguage: string;
  fallbackLanguage?: string;
  updatedAt: Date;
}

export class MultilingualContentModel {
  /**
   * 獲取所有支援的語言
   */
  static async getSupportedLanguages(): Promise<SupportedLanguage[]> {
    const query = `
      SELECT * FROM supported_languages 
      WHERE is_active = true 
      ORDER BY is_default DESC, language_name ASC
    `;
    
    const result: QueryResult = await db.query(query);
    return result.rows.map(row => this.mapRowToLanguage(row));
  }

  /**
   * 驗證語言代碼是否受支援
   */
  static async isLanguageSupported(languageCode: string): Promise<boolean> {
    const query = `
      SELECT 1 FROM supported_languages 
      WHERE language_code = $1 AND is_active = true
    `;
    
    const result: QueryResult = await db.query(query, [languageCode]);
    return result.rows.length > 0;
  }

  /**
   * 獲取預設語言
   */
  static async getDefaultLanguage(): Promise<SupportedLanguage | null> {
    const query = `
      SELECT * FROM supported_languages 
      WHERE is_default = true AND is_active = true 
      LIMIT 1
    `;
    
    const result: QueryResult = await db.query(query);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return this.mapRowToLanguage(result.rows[0]);
  }

  /**
   * 創建多語言內容
   */
  static async createContent(contentData: {
    contentKey: string;
    contentType: MultilingualContent['contentType'];
    languageCode: string;
    contentValue: string;
    contextInfo?: Record<string, any>;
  }): Promise<MultilingualContent> {
    if (!contentData.contentKey || !contentData.contentValue) {
      throw new ValidationError('驗證失敗', [
        { field: 'contentKey', message: '內容鍵不能為空' },
        { field: 'contentValue', message: '內容值不能為空' }
      ]);
    }

    const query = `
      INSERT INTO multilingual_contents (
        content_key, content_type, language_code, content_value, context_info
      )
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (content_key, language_code)
      DO UPDATE SET 
        content_value = $4,
        context_info = $5,
        updated_at = NOW()
      RETURNING *
    `;
    
    const values = [
      contentData.contentKey,
      contentData.contentType,
      contentData.languageCode,
      contentData.contentValue,
      JSON.stringify(contentData.contextInfo || {})
    ];

    const result: QueryResult = await db.query(query, values);
    return this.mapRowToContent(result.rows[0]);
  }

  /**
   * 批量創建多語言內容
   */
  static async createMultipleContents(contents: Array<{
    contentKey: string;
    contentType: MultilingualContent['contentType'];
    translations: Record<string, string>; // languageCode -> contentValue
    contextInfo?: Record<string, any>;
  }>): Promise<MultilingualContent[]> {
    const results: MultilingualContent[] = [];
    
    for (const content of contents) {
      for (const [languageCode, contentValue] of Object.entries(content.translations)) {
        const created = await this.createContent({
          contentKey: content.contentKey,
          contentType: content.contentType,
          languageCode,
          contentValue,
          contextInfo: content.contextInfo
        });
        results.push(created);
      }
    }
    
    return results;
  }

  /**
   * 獲取特定語言的內容
   */
  static async getContentByLanguage(
    languageCode: string, 
    contentType?: string,
    contentKeys?: string[]
  ): Promise<Record<string, string>> {
    let query = `
      SELECT content_key, content_value 
      FROM multilingual_contents 
      WHERE language_code = $1
    `;
    
    const values: any[] = [languageCode];
    let paramIndex = 2;
    
    if (contentType) {
      query += ` AND content_type = $${paramIndex++}`;
      values.push(contentType);
    }
    
    if (contentKeys && contentKeys.length > 0) {
      query += ` AND content_key = ANY($${paramIndex++})`;
      values.push(contentKeys);
    }
    
    const result: QueryResult = await db.query(query, values);
    
    const contentMap: Record<string, string> = {};
    result.rows.forEach(row => {
      contentMap[row.content_key] = row.content_value;
    });
    
    return contentMap;
  }

  /**
   * 獲取內容的所有翻譯
   */
  static async getContentTranslations(contentKey: string): Promise<Record<string, string>> {
    const query = `
      SELECT language_code, content_value 
      FROM multilingual_contents 
      WHERE content_key = $1
    `;
    
    const result: QueryResult = await db.query(query, [contentKey]);
    
    const translations: Record<string, string> = {};
    result.rows.forEach(row => {
      translations[row.language_code] = row.content_value;
    });
    
    return translations;
  }

  /**
   * 獲取用戶語言偏好
   */
  static async getUserLanguagePreference(userId: string): Promise<UserLanguagePreference | null> {
    const query = `
      SELECT * FROM user_language_preferences 
      WHERE user_id = $1
    `;
    
    const result: QueryResult = await db.query(query, [userId]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return this.mapRowToUserPreference(result.rows[0]);
  }

  /**
   * 設定用戶語言偏好
   */
  static async setUserLanguagePreference(preferenceData: {
    userId: string;
    preferredLanguage: string;
    fallbackLanguage?: string;
  }): Promise<UserLanguagePreference> {
    const query = `
      INSERT INTO user_language_preferences (user_id, preferred_language, fallback_language)
      VALUES ($1, $2, $3)
      ON CONFLICT (user_id)
      DO UPDATE SET 
        preferred_language = $2,
        fallback_language = $3,
        updated_at = NOW()
      RETURNING *
    `;
    
    const values = [
      preferenceData.userId,
      preferenceData.preferredLanguage,
      preferenceData.fallbackLanguage || null
    ];

    const result: QueryResult = await db.query(query, values);
    return this.mapRowToUserPreference(result.rows[0]);
  }

  /**
   * 獲取本地化內容（考慮用戶偏好和回退語言）
   */
  static async getLocalizedContent(
    userId: string | null,
    contentKeys: string[],
    defaultLanguage: string = 'zh-TW'
  ): Promise<Record<string, string>> {
    let preferredLanguage = defaultLanguage;
    let fallbackLanguage = defaultLanguage;
    
    // 如果有用戶 ID，獲取用戶語言偏好
    if (userId) {
      const userPreference = await this.getUserLanguagePreference(userId);
      if (userPreference) {
        preferredLanguage = userPreference.preferredLanguage;
        fallbackLanguage = userPreference.fallbackLanguage || defaultLanguage;
      }
    }
    
    // 先嘗試獲取偏好語言的內容
    const preferredContent = await this.getContentByLanguage(preferredLanguage, undefined, contentKeys);
    
    // 如果有缺失的內容，用回退語言補充
    const missingKeys = contentKeys.filter(key => !preferredContent[key]);
    if (missingKeys.length > 0 && fallbackLanguage !== preferredLanguage) {
      const fallbackContent = await this.getContentByLanguage(fallbackLanguage, undefined, missingKeys);
      Object.assign(preferredContent, fallbackContent);
    }
    
    return preferredContent;
  }

  /**
   * 搜尋內容
   */
  static async searchContent(
    searchTerm: string,
    languageCode?: string,
    contentType?: string
  ): Promise<MultilingualContent[]> {
    let query = `
      SELECT * FROM multilingual_contents 
      WHERE content_value ILIKE $1
    `;
    
    const values: any[] = [`%${searchTerm}%`];
    let paramIndex = 2;
    
    if (languageCode) {
      query += ` AND language_code = $${paramIndex++}`;
      values.push(languageCode);
    }
    
    if (contentType) {
      query += ` AND content_type = $${paramIndex++}`;
      values.push(contentType);
    }
    
    query += ` ORDER BY content_key ASC`;
    
    const result: QueryResult = await db.query(query, values);
    return result.rows.map(row => this.mapRowToContent(row));
  }

  /**
   * 更新內容
   */
  static async updateContent(
    contentKey: string,
    languageCode: string,
    contentValue: string
  ): Promise<MultilingualContent | null> {
    const query = `
      UPDATE multilingual_contents 
      SET content_value = $1, updated_at = NOW()
      WHERE content_key = $2 AND language_code = $3
      RETURNING *
    `;
    
    const result: QueryResult = await db.query(query, [contentValue, contentKey, languageCode]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return this.mapRowToContent(result.rows[0]);
  }

  /**
   * 刪除內容
   */
  static async deleteContent(contentKey: string, languageCode?: string): Promise<boolean> {
    let query = `DELETE FROM multilingual_contents WHERE content_key = $1`;
    const values: any[] = [contentKey];
    
    if (languageCode) {
      query += ` AND language_code = $2`;
      values.push(languageCode);
    }
    
    const result: QueryResult = await db.query(query, values);
    return result.rowCount > 0;
  }

  /**
   * 獲取內容統計
   */
  static async getContentStats(): Promise<{
    totalContents: number;
    contentsByLanguage: Record<string, number>;
    contentsByType: Record<string, number>;
  }> {
    const query = `
      SELECT 
        COUNT(*) as total_contents,
        language_code,
        content_type,
        COUNT(*) OVER (PARTITION BY language_code) as lang_count,
        COUNT(*) OVER (PARTITION BY content_type) as type_count
      FROM multilingual_contents
      GROUP BY language_code, content_type
    `;
    
    const result: QueryResult = await db.query(query);
    
    const stats = {
      totalContents: 0,
      contentsByLanguage: {} as Record<string, number>,
      contentsByType: {} as Record<string, number>
    };
    
    result.rows.forEach(row => {
      stats.totalContents = parseInt(row.total_contents);
      stats.contentsByLanguage[row.language_code] = parseInt(row.lang_count);
      stats.contentsByType[row.content_type] = parseInt(row.type_count);
    });
    
    return stats;
  }

  /**
   * 映射資料庫行到 SupportedLanguage 物件
   */
  private static mapRowToLanguage(row: any): SupportedLanguage {
    return {
      id: row.id,
      languageCode: row.language_code,
      languageName: row.language_name,
      nativeName: row.native_name,
      isDefault: row.is_default,
      isActive: row.is_active,
      createdAt: new Date(row.created_at)
    };
  }

  /**
   * 映射資料庫行到 MultilingualContent 物件
   */
  private static mapRowToContent(row: any): MultilingualContent {
    return {
      id: row.id,
      contentKey: row.content_key,
      contentType: row.content_type,
      languageCode: row.language_code,
      contentValue: row.content_value,
      contextInfo: typeof row.context_info === 'string' ? JSON.parse(row.context_info) : row.context_info,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at)
    };
  }

  /**
   * 映射資料庫行到 UserLanguagePreference 物件
   */
  private static mapRowToUserPreference(row: any): UserLanguagePreference {
    return {
      userId: row.user_id,
      preferredLanguage: row.preferred_language,
      fallbackLanguage: row.fallback_language,
      updatedAt: new Date(row.updated_at)
    };
  }
}

export default MultilingualContentModel;