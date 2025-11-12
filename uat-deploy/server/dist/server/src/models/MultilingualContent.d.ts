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
export declare class MultilingualContentModel {
    /**
     * 獲取所有支援的語言
     */
    static getSupportedLanguages(): Promise<SupportedLanguage[]>;
    /**
     * 驗證語言代碼是否受支援
     */
    static isLanguageSupported(languageCode: string): Promise<boolean>;
    /**
     * 獲取預設語言
     */
    static getDefaultLanguage(): Promise<SupportedLanguage | null>;
    /**
     * 創建多語言內容
     */
    static createContent(contentData: {
        contentKey: string;
        contentType: MultilingualContent['contentType'];
        languageCode: string;
        contentValue: string;
        contextInfo?: Record<string, any>;
    }): Promise<MultilingualContent>;
    /**
     * 批量創建多語言內容
     */
    static createMultipleContents(contents: Array<{
        contentKey: string;
        contentType: MultilingualContent['contentType'];
        translations: Record<string, string>;
        contextInfo?: Record<string, any>;
    }>): Promise<MultilingualContent[]>;
    /**
     * 獲取特定語言的內容
     */
    static getContentByLanguage(languageCode: string, contentType?: string, contentKeys?: string[]): Promise<Record<string, string>>;
    /**
     * 獲取內容的所有翻譯
     */
    static getContentTranslations(contentKey: string): Promise<Record<string, string>>;
    /**
     * 獲取用戶語言偏好
     */
    static getUserLanguagePreference(userId: string): Promise<UserLanguagePreference | null>;
    /**
     * 設定用戶語言偏好
     */
    static setUserLanguagePreference(preferenceData: {
        userId: string;
        preferredLanguage: string;
        fallbackLanguage?: string;
    }): Promise<UserLanguagePreference>;
    /**
     * 獲取本地化內容（考慮用戶偏好和回退語言）
     */
    static getLocalizedContent(userId: string | null, contentKeys: string[], defaultLanguage?: string): Promise<Record<string, string>>;
    /**
     * 搜尋內容
     */
    static searchContent(searchTerm: string, languageCode?: string, contentType?: string): Promise<MultilingualContent[]>;
    /**
     * 更新內容
     */
    static updateContent(contentKey: string, languageCode: string, contentValue: string): Promise<MultilingualContent | null>;
    /**
     * 刪除內容
     */
    static deleteContent(contentKey: string, languageCode?: string): Promise<boolean>;
    /**
     * 獲取內容統計
     */
    static getContentStats(): Promise<{
        totalContents: number;
        contentsByLanguage: Record<string, number>;
        contentsByType: Record<string, number>;
    }>;
    /**
     * 映射資料庫行到 SupportedLanguage 物件
     */
    private static mapRowToLanguage;
    /**
     * 映射資料庫行到 MultilingualContent 物件
     */
    private static mapRowToContent;
    /**
     * 映射資料庫行到 UserLanguagePreference 物件
     */
    private static mapRowToUserPreference;
}
export default MultilingualContentModel;
//# sourceMappingURL=MultilingualContent.d.ts.map