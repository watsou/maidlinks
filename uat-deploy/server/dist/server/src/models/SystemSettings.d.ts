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
export declare class SystemSettingsModel {
    private pool;
    constructor();
    getAllSettings(): Promise<SystemSetting[]>;
    getSettingsByCategory(category: string): Promise<SystemSetting[]>;
    getSetting(key: string): Promise<SystemSetting | null>;
    updateSetting(key: string, value: string, updatedBy?: string): Promise<SystemSetting>;
    createSetting(setting: Omit<SystemSetting, 'id' | 'createdAt' | 'updatedAt'>): Promise<SystemSetting>;
    getAllModerationRules(): Promise<ModerationRule[]>;
    getModerationRulesByType(type: string): Promise<ModerationRule[]>;
    createModerationRule(rule: Omit<ModerationRule, 'id' | 'createdAt' | 'updatedAt'>): Promise<ModerationRule>;
    updateModerationRule(id: string, updates: Partial<ModerationRule>): Promise<ModerationRule>;
    deleteModerationRule(id: string): Promise<void>;
    getMultilingualContent(contentKey: string, language?: string): Promise<MultilingualContent[]>;
    getAllContentKeys(): Promise<string[]>;
    createMultilingualContent(content: Omit<MultilingualContent, 'id' | 'createdAt' | 'updatedAt'>): Promise<MultilingualContent>;
    updateMultilingualContent(id: string, updates: Partial<MultilingualContent>): Promise<MultilingualContent>;
    private logSettingChange;
    private camelToSnake;
    getPublicSettings(): Promise<Record<string, any>>;
}
//# sourceMappingURL=SystemSettings.d.ts.map