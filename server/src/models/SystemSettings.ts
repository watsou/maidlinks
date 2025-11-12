import { Pool } from 'pg';
import { db } from '../config/database';

export interface SystemSetting {
  id: string;
  key: string;
  value: string;
  category: 'website' | 'moderation' | 'multilingual' | 'general';
  description?: string;
  dataType: 'string' | 'number' | 'boolean' | 'json';
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ModerationRule {
  id: string;
  type: 'sensitive_word' | 'contact_info' | 'spam_pattern';
  pattern: string;
  action: 'block' | 'flag' | 'replace';
  replacement?: string;
  isActive: boolean;
  severity: 'low' | 'medium' | 'high';
  createdAt: Date;
  updatedAt: Date;
}

export interface MultilingualContent {
  id: string;
  contentKey: string;
  language: string;
  content: string;
  contentType: 'text' | 'html' | 'json';
  category: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class SystemSettingsModel {
  private pool: Pool;

  constructor() {
    this.pool = db;
  }

  // System Settings Management
  async getAllSettings(): Promise<SystemSetting[]> {
    const query = `
      SELECT * FROM system_settings 
      ORDER BY category, key
    `;
    const result = await this.pool.query(query);
    return result.rows;
  }

  async getSettingsByCategory(category: string): Promise<SystemSetting[]> {
    const query = `
      SELECT * FROM system_settings 
      WHERE category = $1 
      ORDER BY key
    `;
    const result = await this.pool.query(query, [category]);
    return result.rows;
  }

  async getSetting(key: string): Promise<SystemSetting | null> {
    const query = `
      SELECT * FROM system_settings 
      WHERE key = $1
    `;
    const result = await this.pool.query(query, [key]);
    return result.rows[0] || null;
  }

  async updateSetting(key: string, value: string, updatedBy?: string): Promise<SystemSetting> {
    const query = `
      UPDATE system_settings 
      SET value = $2, updated_at = CURRENT_TIMESTAMP
      WHERE key = $1
      RETURNING *
    `;
    const result = await this.pool.query(query, [key, value]);
    
    if (result.rows.length === 0) {
      throw new Error(`Setting with key '${key}' not found`);
    }

    // Log the change
    if (updatedBy) {
      await this.logSettingChange(key, value, updatedBy);
    }

    return result.rows[0];
  }

  async createSetting(setting: Omit<SystemSetting, 'id' | 'createdAt' | 'updatedAt'>): Promise<SystemSetting> {
    const query = `
      INSERT INTO system_settings (key, value, category, description, data_type, is_public)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;
    const result = await this.pool.query(query, [
      setting.key,
      setting.value,
      setting.category,
      setting.description,
      setting.dataType,
      setting.isPublic
    ]);
    return result.rows[0];
  }

  // Moderation Rules Management
  async getAllModerationRules(): Promise<ModerationRule[]> {
    const query = `
      SELECT * FROM moderation_rules 
      WHERE is_active = true
      ORDER BY severity DESC, type
    `;
    const result = await this.pool.query(query);
    return result.rows;
  }

  async getModerationRulesByType(type: string): Promise<ModerationRule[]> {
    const query = `
      SELECT * FROM moderation_rules 
      WHERE type = $1 AND is_active = true
      ORDER BY severity DESC
    `;
    const result = await this.pool.query(query, [type]);
    return result.rows;
  }

  async createModerationRule(rule: Omit<ModerationRule, 'id' | 'createdAt' | 'updatedAt'>): Promise<ModerationRule> {
    const query = `
      INSERT INTO moderation_rules (type, pattern, action, replacement, is_active, severity)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;
    const result = await this.pool.query(query, [
      rule.type,
      rule.pattern,
      rule.action,
      rule.replacement,
      rule.isActive,
      rule.severity
    ]);
    return result.rows[0];
  }

  async updateModerationRule(id: string, updates: Partial<ModerationRule>): Promise<ModerationRule> {
    const setClause = Object.keys(updates)
      .filter(key => key !== 'id' && key !== 'createdAt' && key !== 'updatedAt')
      .map((key, index) => `${this.camelToSnake(key)} = $${index + 2}`)
      .join(', ');

    const values = Object.keys(updates)
      .filter(key => key !== 'id' && key !== 'createdAt' && key !== 'updatedAt')
      .map(key => updates[key as keyof ModerationRule]);

    const query = `
      UPDATE moderation_rules 
      SET ${setClause}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING *
    `;
    const result = await this.pool.query(query, [id, ...values]);
    
    if (result.rows.length === 0) {
      throw new Error(`Moderation rule with id '${id}' not found`);
    }

    return result.rows[0];
  }

  async deleteModerationRule(id: string): Promise<void> {
    const query = `
      UPDATE moderation_rules 
      SET is_active = false, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
    `;
    await this.pool.query(query, [id]);
  }

  // Multilingual Content Management
  async getMultilingualContent(contentKey: string, language?: string): Promise<MultilingualContent[]> {
    let query = `
      SELECT * FROM multilingual_content 
      WHERE content_key = $1 AND is_active = true
    `;
    const params = [contentKey];

    if (language) {
      query += ` AND language = $2`;
      params.push(language);
    }

    query += ` ORDER BY language`;
    const result = await this.pool.query(query, params);
    return result.rows;
  }

  async getAllContentKeys(): Promise<string[]> {
    const query = `
      SELECT DISTINCT content_key 
      FROM multilingual_content 
      WHERE is_active = true
      ORDER BY content_key
    `;
    const result = await this.pool.query(query);
    return result.rows.map(row => row.content_key);
  }

  async createMultilingualContent(content: Omit<MultilingualContent, 'id' | 'createdAt' | 'updatedAt'>): Promise<MultilingualContent> {
    const query = `
      INSERT INTO multilingual_content (content_key, language, content, content_type, category, is_active)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;
    const result = await this.pool.query(query, [
      content.contentKey,
      content.language,
      content.content,
      content.contentType,
      content.category,
      content.isActive
    ]);
    return result.rows[0];
  }

  async updateMultilingualContent(id: string, updates: Partial<MultilingualContent>): Promise<MultilingualContent> {
    const setClause = Object.keys(updates)
      .filter(key => key !== 'id' && key !== 'createdAt' && key !== 'updatedAt')
      .map((key, index) => `${this.camelToSnake(key)} = $${index + 2}`)
      .join(', ');

    const values = Object.keys(updates)
      .filter(key => key !== 'id' && key !== 'createdAt' && key !== 'updatedAt')
      .map(key => updates[key as keyof MultilingualContent]);

    const query = `
      UPDATE multilingual_content 
      SET ${setClause}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING *
    `;
    const result = await this.pool.query(query, [id, ...values]);
    
    if (result.rows.length === 0) {
      throw new Error(`Multilingual content with id '${id}' not found`);
    }

    return result.rows[0];
  }

  // Helper Methods
  private async logSettingChange(key: string, newValue: string, updatedBy: string): Promise<void> {
    const query = `
      INSERT INTO system_settings_log (setting_key, new_value, updated_by, updated_at)
      VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
    `;
    await this.pool.query(query, [key, newValue, updatedBy]);
  }

  private camelToSnake(str: string): string {
    return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
  }

  // Public Settings (for frontend)
  async getPublicSettings(): Promise<Record<string, any>> {
    const query = `
      SELECT key, value, data_type 
      FROM system_settings 
      WHERE is_public = true
    `;
    const result = await this.pool.query(query);
    
    const settings: Record<string, any> = {};
    result.rows.forEach(row => {
      let value = row.value;
      
      // Parse value based on data type
      switch (row.data_type) {
        case 'number':
          value = parseFloat(row.value);
          break;
        case 'boolean':
          value = row.value === 'true';
          break;
        case 'json':
          try {
            value = JSON.parse(row.value);
          } catch (e) {
            value = row.value;
          }
          break;
        default:
          value = row.value;
      }
      
      settings[row.key] = value;
    });
    
    return settings;
  }
}