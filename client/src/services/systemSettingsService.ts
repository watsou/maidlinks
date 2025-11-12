import { api } from './api';

export interface SystemSetting {
  id: string;
  key: string;
  value: string;
  category: 'website' | 'moderation' | 'multilingual' | 'general';
  description?: string;
  dataType: 'string' | 'number' | 'boolean' | 'json';
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ModerationRule {
  id: string;
  type: 'sensitive_word' | 'contact_info' | 'spam_pattern';
  pattern: string;
  action: 'block' | 'flag' | 'replace';
  replacement?: string;
  isActive: boolean;
  severity: 'low' | 'medium' | 'high';
  createdAt: string;
  updatedAt: string;
}

export interface MultilingualContent {
  id: string;
  contentKey: string;
  language: string;
  content: string;
  contentType: 'text' | 'html' | 'json';
  category: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ContentModerationResult {
  isBlocked: boolean;
  flagged: boolean;
  modifiedContent?: string;
  violations: {
    type: string;
    pattern: string;
    severity: string;
  }[];
}

class SystemSettingsService {
  // Public endpoints (no authentication required)
  async getPublicSettings(): Promise<{ success: boolean; data: Record<string, any> }> {
    const response = await api.get('/system-settings/public');
    return response.data;
  }

  async getMultilingualContentByKey(contentKey: string, language?: string): Promise<{ success: boolean; data: MultilingualContent[] }> {
    const params = language ? { language } : {};
    const response = await api.get(`/system-settings/content/${contentKey}`, { params });
    return response.data;
  }

  // Admin endpoints (authentication required)
  async getAllSettings(): Promise<{ success: boolean; data: SystemSetting[] }> {
    const response = await api.get('/system-settings/settings');
    return response.data;
  }

  async getSettingsByCategory(category: string): Promise<{ success: boolean; data: SystemSetting[] }> {
    const response = await api.get('/system-settings/settings', { params: { category } });
    return response.data;
  }

  async getSetting(key: string): Promise<{ success: boolean; data: SystemSetting }> {
    const response = await api.get(`/system-settings/settings/${key}`);
    return response.data;
  }

  async updateSetting(key: string, value: any): Promise<{ success: boolean; data: SystemSetting }> {
    const response = await api.put(`/system-settings/settings/${key}`, { value });
    return response.data;
  }

  async createSetting(setting: Omit<SystemSetting, 'id' | 'createdAt' | 'updatedAt'>): Promise<{ success: boolean; data: SystemSetting }> {
    const response = await api.post('/system-settings/settings', setting);
    return response.data;
  }

  // Moderation Rules
  async getAllModerationRules(): Promise<{ success: boolean; data: ModerationRule[] }> {
    const response = await api.get('/system-settings/moderation-rules');
    return response.data;
  }

  async getModerationRulesByType(type: string): Promise<{ success: boolean; data: ModerationRule[] }> {
    const response = await api.get('/system-settings/moderation-rules', { params: { type } });
    return response.data;
  }

  async createModerationRule(rule: Omit<ModerationRule, 'id' | 'createdAt' | 'updatedAt'>): Promise<{ success: boolean; data: ModerationRule }> {
    const response = await api.post('/system-settings/moderation-rules', rule);
    return response.data;
  }

  async updateModerationRule(id: string, updates: Partial<ModerationRule>): Promise<{ success: boolean; data: ModerationRule }> {
    const response = await api.put(`/system-settings/moderation-rules/${id}`, updates);
    return response.data;
  }

  async deleteModerationRule(id: string): Promise<{ success: boolean; message: string }> {
    const response = await api.delete(`/system-settings/moderation-rules/${id}`);
    return response.data;
  }

  async moderateContent(content: string): Promise<{ success: boolean; data: ContentModerationResult }> {
    const response = await api.post('/system-settings/moderate-content', { content });
    return response.data;
  }

  // Multilingual Content
  async getAllContentKeys(): Promise<{ success: boolean; data: string[] }> {
    const response = await api.get('/system-settings/multilingual-content');
    return response.data;
  }

  async getMultilingualContent(contentKey?: string, language?: string): Promise<{ success: boolean; data: MultilingualContent[] }> {
    if (contentKey) {
      return this.getMultilingualContentByKey(contentKey, language);
    }
    
    // Get all multilingual content for admin
    const response = await api.get('/system-settings/multilingual-content/all');
    return response.data;
  }

  async createMultilingualContent(content: Omit<MultilingualContent, 'id' | 'createdAt' | 'updatedAt'>): Promise<{ success: boolean; data: MultilingualContent }> {
    const response = await api.post('/system-settings/multilingual-content', content);
    return response.data;
  }

  async updateMultilingualContent(id: string, updates: Partial<MultilingualContent>): Promise<{ success: boolean; data: MultilingualContent }> {
    const response = await api.put(`/system-settings/multilingual-content/${id}`, updates);
    return response.data;
  }

  async bulkCreateMultilingualContent(contents: Omit<MultilingualContent, 'id' | 'createdAt' | 'updatedAt'>[]): Promise<{ success: boolean; data: any[] }> {
    const response = await api.post('/system-settings/multilingual-content/bulk', { contents });
    return response.data;
  }

  // Utility methods for frontend
  async getTranslation(key: string, language: string, fallback?: string): Promise<string> {
    try {
      const response = await this.getMultilingualContentByKey(key, language);
      if (response.success && response.data.length > 0) {
        return response.data[0].content;
      }
      
      // Try fallback language (English)
      if (language !== 'en') {
        const fallbackResponse = await this.getMultilingualContentByKey(key, 'en');
        if (fallbackResponse.success && fallbackResponse.data.length > 0) {
          return fallbackResponse.data[0].content;
        }
      }
      
      return fallback || key;
    } catch (error) {
      console.error(`Failed to get translation for ${key}:`, error);
      return fallback || key;
    }
  }

  async getPublicSetting(key: string, defaultValue?: any): Promise<any> {
    try {
      const response = await this.getPublicSettings();
      if (response.success && response.data[key] !== undefined) {
        return response.data[key];
      }
      return defaultValue;
    } catch (error) {
      console.error(`Failed to get public setting ${key}:`, error);
      return defaultValue;
    }
  }

  // Cache for public settings and translations
  private settingsCache: Record<string, any> = {};
  private translationsCache: Record<string, Record<string, string>> = {};
  private cacheExpiry: number = 5 * 60 * 1000; // 5 minutes
  private lastCacheUpdate: number = 0;

  async getCachedPublicSettings(): Promise<Record<string, any>> {
    const now = Date.now();
    if (now - this.lastCacheUpdate > this.cacheExpiry || Object.keys(this.settingsCache).length === 0) {
      try {
        const response = await this.getPublicSettings();
        if (response.success) {
          this.settingsCache = response.data;
          this.lastCacheUpdate = now;
        }
      } catch (error) {
        console.error('Failed to refresh settings cache:', error);
      }
    }
    return this.settingsCache;
  }

  async getCachedTranslation(key: string, language: string, fallback?: string): Promise<string> {
    if (!this.translationsCache[language]) {
      this.translationsCache[language] = {};
    }

    if (this.translationsCache[language][key]) {
      return this.translationsCache[language][key];
    }

    const translation = await this.getTranslation(key, language, fallback);
    this.translationsCache[language][key] = translation;
    return translation;
  }

  clearCache(): void {
    this.settingsCache = {};
    this.translationsCache = {};
    this.lastCacheUpdate = 0;
  }
}

export const systemSettingsService = new SystemSettingsService();