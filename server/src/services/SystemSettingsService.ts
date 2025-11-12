import { SystemSettingsModel, SystemSetting, ModerationRule, MultilingualContent } from '../models/SystemSettings';
import { logger } from '../utils/simpleLogger';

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

export class SystemSettingsService {
  private systemSettingsModel: SystemSettingsModel;
  private settingsCache: Map<string, any> = new Map();
  private moderationRulesCache: ModerationRule[] = [];
  private cacheExpiry: number = 5 * 60 * 1000; // 5 minutes
  private lastCacheUpdate: number = 0;

  constructor() {
    this.systemSettingsModel = new SystemSettingsModel();
    this.refreshCache();
  }

  // Settings Management
  async getAllSettings(): Promise<SystemSetting[]> {
    try {
      return await this.systemSettingsModel.getAllSettings();
    } catch (error: any) {
      logger.error('Error fetching all settings:', error);
      throw new Error('Failed to fetch system settings');
    }
  }

  async getSettingsByCategory(category: string): Promise<SystemSetting[]> {
    try {
      return await this.systemSettingsModel.getSettingsByCategory(category);
    } catch (error: any) {
      logger.error(`Error fetching settings for category ${category}:`, error);
      throw new Error(`Failed to fetch settings for category: ${category}`);
    }
  }

  async getSetting(key: string): Promise<any> {
    try {
      // Check cache first
      if (this.settingsCache.has(key) && this.isCacheValid()) {
        return this.settingsCache.get(key);
      }

      const setting = await this.systemSettingsModel.getSetting(key);
      if (!setting) {
        return null;
      }

      // Parse value based on data type
      let value = this.parseSettingValue(setting.value, setting.dataType);
      
      // Cache the parsed value
      this.settingsCache.set(key, value);
      
      return value;
    } catch (error: any) {
      logger.error(`Error fetching setting ${key}:`, error);
      throw new Error(`Failed to fetch setting: ${key}`);
    }
  }

  async updateSetting(key: string, value: any, updatedBy: string): Promise<SystemSetting> {
    try {
      // Convert value to string for storage
      const stringValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
      
      const updatedSetting = await this.systemSettingsModel.updateSetting(key, stringValue, updatedBy);
      
      // Update cache
      this.settingsCache.set(key, value);
      
      logger.info(`Setting ${key} updated by ${updatedBy}`);
      return updatedSetting;
    } catch (error: any) {
      logger.error(`Error updating setting ${key}:`, error);
      throw new Error(`Failed to update setting: ${key}`);
    }
  }

  async createSetting(setting: Omit<SystemSetting, 'id' | 'createdAt' | 'updatedAt'>): Promise<SystemSetting> {
    try {
      const newSetting = await this.systemSettingsModel.createSetting(setting);
      
      // Update cache
      const parsedValue = this.parseSettingValue(setting.value, setting.dataType);
      this.settingsCache.set(setting.key, parsedValue);
      
      logger.info(`New setting created: ${setting.key}`);
      return newSetting;
    } catch (error: any) {
      logger.error('Error creating setting:', error);
      throw new Error('Failed to create setting');
    }
  }

  // Moderation Rules Management
  async getAllModerationRules(): Promise<ModerationRule[]> {
    try {
      return await this.systemSettingsModel.getAllModerationRules();
    } catch (error: any) {
      logger.error('Error fetching moderation rules:', error);
      throw new Error('Failed to fetch moderation rules');
    }
  }

  async createModerationRule(rule: Omit<ModerationRule, 'id' | 'createdAt' | 'updatedAt'>): Promise<ModerationRule> {
    try {
      const newRule = await this.systemSettingsModel.createModerationRule(rule);
      
      // Refresh moderation rules cache
      await this.refreshModerationRulesCache();
      
      logger.info(`New moderation rule created: ${rule.type} - ${rule.pattern}`);
      return newRule;
    } catch (error: any) {
      logger.error('Error creating moderation rule:', error);
      throw new Error('Failed to create moderation rule');
    }
  }

  async updateModerationRule(id: string, updates: Partial<ModerationRule>): Promise<ModerationRule> {
    try {
      const updatedRule = await this.systemSettingsModel.updateModerationRule(id, updates);
      
      // Refresh moderation rules cache
      await this.refreshModerationRulesCache();
      
      logger.info(`Moderation rule updated: ${id}`);
      return updatedRule;
    } catch (error: any) {
      logger.error(`Error updating moderation rule ${id}:`, error);
      throw new Error(`Failed to update moderation rule: ${id}`);
    }
  }

  async deleteModerationRule(id: string): Promise<void> {
    try {
      await this.systemSettingsModel.deleteModerationRule(id);
      
      // Refresh moderation rules cache
      await this.refreshModerationRulesCache();
      
      logger.info(`Moderation rule deleted: ${id}`);
    } catch (error: any) {
      logger.error(`Error deleting moderation rule ${id}:`, error);
      throw new Error(`Failed to delete moderation rule: ${id}`);
    }
  }

  // Content Moderation
  async moderateContent(content: string): Promise<ContentModerationResult> {
    try {
      // Ensure moderation rules are cached
      if (!this.isCacheValid()) {
        await this.refreshModerationRulesCache();
      }

      const result: ContentModerationResult = {
        isBlocked: false,
        flagged: false,
        modifiedContent: content,
        violations: []
      };

      let modifiedContent = content;

      for (const rule of this.moderationRulesCache) {
        if (!rule.isActive) continue;

        const regex = new RegExp(rule.pattern, 'gi');
        const matches = content.match(regex);

        if (matches) {
          result.violations.push({
            type: rule.type,
            pattern: rule.pattern,
            severity: rule.severity
          });

          switch (rule.action) {
            case 'block':
              result.isBlocked = true;
              break;
            case 'flag':
              result.flagged = true;
              break;
            case 'replace':
              if (rule.replacement) {
                modifiedContent = modifiedContent.replace(regex, rule.replacement);
              }
              break;
          }

          // High severity violations always block
          if (rule.severity === 'high') {
            result.isBlocked = true;
          }
        }
      }

      result.modifiedContent = modifiedContent;
      return result;
    } catch (error: any) {
      logger.error('Error moderating content:', error);
      throw new Error('Failed to moderate content');
    }
  }

  // Multilingual Content Management
  async getMultilingualContent(contentKey: string, language?: string): Promise<MultilingualContent[]> {
    try {
      return await this.systemSettingsModel.getMultilingualContent(contentKey, language);
    } catch (error: any) {
      logger.error(`Error fetching multilingual content for ${contentKey}:`, error);
      throw new Error(`Failed to fetch multilingual content: ${contentKey}`);
    }
  }

  async getAllContentKeys(): Promise<string[]> {
    try {
      return await this.systemSettingsModel.getAllContentKeys();
    } catch (error: any) {
      logger.error('Error fetching content keys:', error);
      throw new Error('Failed to fetch content keys');
    }
  }

  async createMultilingualContent(content: Omit<MultilingualContent, 'id' | 'createdAt' | 'updatedAt'>): Promise<MultilingualContent> {
    try {
      const newContent = await this.systemSettingsModel.createMultilingualContent(content);
      logger.info(`New multilingual content created: ${content.contentKey} (${content.language})`);
      return newContent;
    } catch (error: any) {
      logger.error('Error creating multilingual content:', error);
      throw new Error('Failed to create multilingual content');
    }
  }

  async updateMultilingualContent(id: string, updates: Partial<MultilingualContent>): Promise<MultilingualContent> {
    try {
      const updatedContent = await this.systemSettingsModel.updateMultilingualContent(id, updates);
      logger.info(`Multilingual content updated: ${id}`);
      return updatedContent;
    } catch (error: any) {
      logger.error(`Error updating multilingual content ${id}:`, error);
      throw new Error(`Failed to update multilingual content: ${id}`);
    }
  }

  // Public API for frontend
  async getPublicSettings(): Promise<Record<string, any>> {
    try {
      return await this.systemSettingsModel.getPublicSettings();
    } catch (error: any) {
      logger.error('Error fetching public settings:', error);
      throw new Error('Failed to fetch public settings');
    }
  }

  // Cache Management
  private async refreshCache(): Promise<void> {
    try {
      await this.refreshModerationRulesCache();
      this.lastCacheUpdate = Date.now();
    } catch (error: any) {
      logger.error('Error refreshing cache:', error);
    }
  }

  private async refreshModerationRulesCache(): Promise<void> {
    this.moderationRulesCache = await this.systemSettingsModel.getAllModerationRules();
  }

  private isCacheValid(): boolean {
    return Date.now() - this.lastCacheUpdate < this.cacheExpiry;
  }

  private parseSettingValue(value: string, dataType: string): any {
    switch (dataType) {
      case 'number':
        return parseFloat(value);
      case 'boolean':
        return value === 'true';
      case 'json':
        try {
          return JSON.parse(value);
        } catch (e) {
          return value;
        }
      default:
        return value;
    }
  }

  // Initialize default settings
  async initializeDefaultSettings(): Promise<void> {
    try {
      const defaultSettings = [
        {
          key: 'site_name',
          value: 'MaidLinks',
          category: 'website' as const,
          description: 'Website name',
          dataType: 'string' as const,
          isPublic: true
        },
        {
          key: 'max_photos_per_profile',
          value: '10',
          category: 'website' as const,
          description: 'Maximum photos per helper profile',
          dataType: 'number' as const,
          isPublic: true
        },
        {
          key: 'enable_content_moderation',
          value: 'true',
          category: 'moderation' as const,
          description: 'Enable automatic content moderation',
          dataType: 'boolean' as const,
          isPublic: false
        },
        {
          key: 'supported_languages',
          value: JSON.stringify(['zh-TW', 'en', 'id', 'th', 'vi', 'my']),
          category: 'multilingual' as const,
          description: 'Supported platform languages',
          dataType: 'json' as const,
          isPublic: true
        }
      ];

      for (const setting of defaultSettings) {
        const existing = await this.systemSettingsModel.getSetting(setting.key);
        if (!existing) {
          await this.systemSettingsModel.createSetting(setting);
        }
      }

      // Initialize default moderation rules
      const defaultModerationRules = [
        {
          type: 'contact_info' as const,
          pattern: '\\b\\d{8,15}\\b',
          action: 'block' as const,
          replacement: '[聯繫方式已隱藏]',
          isActive: true,
          severity: 'high' as const
        },
        {
          type: 'contact_info' as const,
          pattern: '\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Z|a-z]{2,}\\b',
          action: 'block' as const,
          replacement: '[電子郵件已隱藏]',
          isActive: true,
          severity: 'high' as const
        },
        {
          type: 'sensitive_word' as const,
          pattern: '(私下|私聊|加我|聯絡我)',
          action: 'flag' as const,
          replacement: undefined,
          isActive: true,
          severity: 'medium' as const
        }
      ];

      for (const rule of defaultModerationRules) {
        const existing = await this.systemSettingsModel.getModerationRulesByType(rule.type);
        const ruleExists = existing.some(r => r.pattern === rule.pattern);
        if (!ruleExists) {
          await this.systemSettingsModel.createModerationRule(rule);
        }
      }

      logger.info('Default settings and moderation rules initialized');
    } catch (error: any) {
      logger.error('Error initializing default settings:', error);
    }
  }
}