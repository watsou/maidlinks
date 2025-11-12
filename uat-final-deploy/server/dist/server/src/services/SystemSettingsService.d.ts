import { SystemSetting, ModerationRule, MultilingualContent } from '../models/SystemSettings';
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
export declare class SystemSettingsService {
    private systemSettingsModel;
    private settingsCache;
    private moderationRulesCache;
    private cacheExpiry;
    private lastCacheUpdate;
    constructor();
    getAllSettings(): Promise<SystemSetting[]>;
    getSettingsByCategory(category: string): Promise<SystemSetting[]>;
    getSetting(key: string): Promise<any>;
    updateSetting(key: string, value: any, updatedBy: string): Promise<SystemSetting>;
    createSetting(setting: Omit<SystemSetting, 'id' | 'createdAt' | 'updatedAt'>): Promise<SystemSetting>;
    getAllModerationRules(): Promise<ModerationRule[]>;
    createModerationRule(rule: Omit<ModerationRule, 'id' | 'createdAt' | 'updatedAt'>): Promise<ModerationRule>;
    updateModerationRule(id: string, updates: Partial<ModerationRule>): Promise<ModerationRule>;
    deleteModerationRule(id: string): Promise<void>;
    moderateContent(content: string): Promise<ContentModerationResult>;
    getMultilingualContent(contentKey: string, language?: string): Promise<MultilingualContent[]>;
    getAllContentKeys(): Promise<string[]>;
    createMultilingualContent(content: Omit<MultilingualContent, 'id' | 'createdAt' | 'updatedAt'>): Promise<MultilingualContent>;
    updateMultilingualContent(id: string, updates: Partial<MultilingualContent>): Promise<MultilingualContent>;
    getPublicSettings(): Promise<Record<string, any>>;
    private refreshCache;
    private refreshModerationRulesCache;
    private isCacheValid;
    private parseSettingValue;
    initializeDefaultSettings(): Promise<void>;
}
//# sourceMappingURL=SystemSettingsService.d.ts.map