"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SystemSettingsService = void 0;
const SystemSettings_1 = require("../models/SystemSettings");
const simpleLogger_1 = require("../utils/simpleLogger");
class SystemSettingsService {
    constructor() {
        this.settingsCache = new Map();
        this.moderationRulesCache = [];
        this.cacheExpiry = 5 * 60 * 1000; // 5 minutes
        this.lastCacheUpdate = 0;
        this.systemSettingsModel = new SystemSettings_1.SystemSettingsModel();
        this.refreshCache();
    }
    // Settings Management
    async getAllSettings() {
        try {
            return await this.systemSettingsModel.getAllSettings();
        }
        catch (error) {
            simpleLogger_1.logger.error('Error fetching all settings:', error);
            throw new Error('Failed to fetch system settings');
        }
    }
    async getSettingsByCategory(category) {
        try {
            return await this.systemSettingsModel.getSettingsByCategory(category);
        }
        catch (error) {
            simpleLogger_1.logger.error(`Error fetching settings for category ${category}:`, error);
            throw new Error(`Failed to fetch settings for category: ${category}`);
        }
    }
    async getSetting(key) {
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
        }
        catch (error) {
            simpleLogger_1.logger.error(`Error fetching setting ${key}:`, error);
            throw new Error(`Failed to fetch setting: ${key}`);
        }
    }
    async updateSetting(key, value, updatedBy) {
        try {
            // Convert value to string for storage
            const stringValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
            const updatedSetting = await this.systemSettingsModel.updateSetting(key, stringValue, updatedBy);
            // Update cache
            this.settingsCache.set(key, value);
            simpleLogger_1.logger.info(`Setting ${key} updated by ${updatedBy}`);
            return updatedSetting;
        }
        catch (error) {
            simpleLogger_1.logger.error(`Error updating setting ${key}:`, error);
            throw new Error(`Failed to update setting: ${key}`);
        }
    }
    async createSetting(setting) {
        try {
            const newSetting = await this.systemSettingsModel.createSetting(setting);
            // Update cache
            const parsedValue = this.parseSettingValue(setting.value, setting.dataType);
            this.settingsCache.set(setting.key, parsedValue);
            simpleLogger_1.logger.info(`New setting created: ${setting.key}`);
            return newSetting;
        }
        catch (error) {
            simpleLogger_1.logger.error('Error creating setting:', error);
            throw new Error('Failed to create setting');
        }
    }
    // Moderation Rules Management
    async getAllModerationRules() {
        try {
            return await this.systemSettingsModel.getAllModerationRules();
        }
        catch (error) {
            simpleLogger_1.logger.error('Error fetching moderation rules:', error);
            throw new Error('Failed to fetch moderation rules');
        }
    }
    async createModerationRule(rule) {
        try {
            const newRule = await this.systemSettingsModel.createModerationRule(rule);
            // Refresh moderation rules cache
            await this.refreshModerationRulesCache();
            simpleLogger_1.logger.info(`New moderation rule created: ${rule.type} - ${rule.pattern}`);
            return newRule;
        }
        catch (error) {
            simpleLogger_1.logger.error('Error creating moderation rule:', error);
            throw new Error('Failed to create moderation rule');
        }
    }
    async updateModerationRule(id, updates) {
        try {
            const updatedRule = await this.systemSettingsModel.updateModerationRule(id, updates);
            // Refresh moderation rules cache
            await this.refreshModerationRulesCache();
            simpleLogger_1.logger.info(`Moderation rule updated: ${id}`);
            return updatedRule;
        }
        catch (error) {
            simpleLogger_1.logger.error(`Error updating moderation rule ${id}:`, error);
            throw new Error(`Failed to update moderation rule: ${id}`);
        }
    }
    async deleteModerationRule(id) {
        try {
            await this.systemSettingsModel.deleteModerationRule(id);
            // Refresh moderation rules cache
            await this.refreshModerationRulesCache();
            simpleLogger_1.logger.info(`Moderation rule deleted: ${id}`);
        }
        catch (error) {
            simpleLogger_1.logger.error(`Error deleting moderation rule ${id}:`, error);
            throw new Error(`Failed to delete moderation rule: ${id}`);
        }
    }
    // Content Moderation
    async moderateContent(content) {
        try {
            // Ensure moderation rules are cached
            if (!this.isCacheValid()) {
                await this.refreshModerationRulesCache();
            }
            const result = {
                isBlocked: false,
                flagged: false,
                modifiedContent: content,
                violations: []
            };
            let modifiedContent = content;
            for (const rule of this.moderationRulesCache) {
                if (!rule.isActive)
                    continue;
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
        }
        catch (error) {
            simpleLogger_1.logger.error('Error moderating content:', error);
            throw new Error('Failed to moderate content');
        }
    }
    // Multilingual Content Management
    async getMultilingualContent(contentKey, language) {
        try {
            return await this.systemSettingsModel.getMultilingualContent(contentKey, language);
        }
        catch (error) {
            simpleLogger_1.logger.error(`Error fetching multilingual content for ${contentKey}:`, error);
            throw new Error(`Failed to fetch multilingual content: ${contentKey}`);
        }
    }
    async getAllContentKeys() {
        try {
            return await this.systemSettingsModel.getAllContentKeys();
        }
        catch (error) {
            simpleLogger_1.logger.error('Error fetching content keys:', error);
            throw new Error('Failed to fetch content keys');
        }
    }
    async createMultilingualContent(content) {
        try {
            const newContent = await this.systemSettingsModel.createMultilingualContent(content);
            simpleLogger_1.logger.info(`New multilingual content created: ${content.contentKey} (${content.language})`);
            return newContent;
        }
        catch (error) {
            simpleLogger_1.logger.error('Error creating multilingual content:', error);
            throw new Error('Failed to create multilingual content');
        }
    }
    async updateMultilingualContent(id, updates) {
        try {
            const updatedContent = await this.systemSettingsModel.updateMultilingualContent(id, updates);
            simpleLogger_1.logger.info(`Multilingual content updated: ${id}`);
            return updatedContent;
        }
        catch (error) {
            simpleLogger_1.logger.error(`Error updating multilingual content ${id}:`, error);
            throw new Error(`Failed to update multilingual content: ${id}`);
        }
    }
    // Public API for frontend
    async getPublicSettings() {
        try {
            return await this.systemSettingsModel.getPublicSettings();
        }
        catch (error) {
            simpleLogger_1.logger.error('Error fetching public settings:', error);
            throw new Error('Failed to fetch public settings');
        }
    }
    // Cache Management
    async refreshCache() {
        try {
            await this.refreshModerationRulesCache();
            this.lastCacheUpdate = Date.now();
        }
        catch (error) {
            simpleLogger_1.logger.error('Error refreshing cache:', error);
        }
    }
    async refreshModerationRulesCache() {
        this.moderationRulesCache = await this.systemSettingsModel.getAllModerationRules();
    }
    isCacheValid() {
        return Date.now() - this.lastCacheUpdate < this.cacheExpiry;
    }
    parseSettingValue(value, dataType) {
        switch (dataType) {
            case 'number':
                return parseFloat(value);
            case 'boolean':
                return value === 'true';
            case 'json':
                try {
                    return JSON.parse(value);
                }
                catch (e) {
                    return value;
                }
            default:
                return value;
        }
    }
    // Initialize default settings
    async initializeDefaultSettings() {
        try {
            const defaultSettings = [
                {
                    key: 'site_name',
                    value: 'MaidLinks',
                    category: 'website',
                    description: 'Website name',
                    dataType: 'string',
                    isPublic: true
                },
                {
                    key: 'max_photos_per_profile',
                    value: '10',
                    category: 'website',
                    description: 'Maximum photos per helper profile',
                    dataType: 'number',
                    isPublic: true
                },
                {
                    key: 'enable_content_moderation',
                    value: 'true',
                    category: 'moderation',
                    description: 'Enable automatic content moderation',
                    dataType: 'boolean',
                    isPublic: false
                },
                {
                    key: 'supported_languages',
                    value: JSON.stringify(['zh-TW', 'en', 'id', 'th', 'vi', 'my']),
                    category: 'multilingual',
                    description: 'Supported platform languages',
                    dataType: 'json',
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
                    type: 'contact_info',
                    pattern: '\\b\\d{8,15}\\b',
                    action: 'block',
                    replacement: '[聯繫方式已隱藏]',
                    isActive: true,
                    severity: 'high'
                },
                {
                    type: 'contact_info',
                    pattern: '\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Z|a-z]{2,}\\b',
                    action: 'block',
                    replacement: '[電子郵件已隱藏]',
                    isActive: true,
                    severity: 'high'
                },
                {
                    type: 'sensitive_word',
                    pattern: '(私下|私聊|加我|聯絡我)',
                    action: 'flag',
                    replacement: undefined,
                    isActive: true,
                    severity: 'medium'
                }
            ];
            for (const rule of defaultModerationRules) {
                const existing = await this.systemSettingsModel.getModerationRulesByType(rule.type);
                const ruleExists = existing.some(r => r.pattern === rule.pattern);
                if (!ruleExists) {
                    await this.systemSettingsModel.createModerationRule(rule);
                }
            }
            simpleLogger_1.logger.info('Default settings and moderation rules initialized');
        }
        catch (error) {
            simpleLogger_1.logger.error('Error initializing default settings:', error);
        }
    }
}
exports.SystemSettingsService = SystemSettingsService;
//# sourceMappingURL=SystemSettingsService.js.map