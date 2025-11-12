export interface PersonalityAssessment {
    id: string;
    userId: string;
    assessmentType: 'mbti' | 'big5' | 'custom';
    personalityType?: string;
    traits: Record<string, number>;
    compatibilityScores: Record<string, number>;
    assessmentDate: Date;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}
export interface PersonalityCompatibilityRule {
    id: string;
    personalityType1: string;
    personalityType2: string;
    compatibilityScore: number;
    compatibilityDescription: string;
    workingTips: string;
    createdAt: Date;
}
export declare class PersonalityAssessmentModel {
    /**
     * 創建性格評估
     */
    static create(assessmentData: {
        userId: string;
        assessmentType: 'mbti' | 'big5' | 'custom';
        personalityType?: string;
        traits?: Record<string, number>;
        compatibilityScores?: Record<string, number>;
    }): Promise<PersonalityAssessment>;
    /**
     * 根據用戶 ID 獲取最新的性格評估
     */
    static getLatestByUserId(userId: string, assessmentType?: string): Promise<PersonalityAssessment | null>;
    /**
     * 獲取用戶所有性格評估歷史
     */
    static getHistoryByUserId(userId: string): Promise<PersonalityAssessment[]>;
    /**
     * 更新性格評估
     */
    static update(id: string, updates: Partial<PersonalityAssessment>): Promise<PersonalityAssessment | null>;
    /**
     * 根據 ID 獲取性格評估
     */
    static getById(id: string): Promise<PersonalityAssessment | null>;
    /**
     * 計算兩個性格類型的相容性
     */
    static getCompatibilityScore(type1: string, type2: string): Promise<number>;
    /**
     * 獲取性格相容性規則和建議
     */
    static getCompatibilityRule(type1: string, type2: string): Promise<PersonalityCompatibilityRule | null>;
    /**
     * 獲取所有相容性規則
     */
    static getAllCompatibilityRules(): Promise<PersonalityCompatibilityRule[]>;
    /**
     * 創建相容性規則
     */
    static createCompatibilityRule(ruleData: {
        personalityType1: string;
        personalityType2: string;
        compatibilityScore: number;
        compatibilityDescription: string;
        workingTips: string;
    }): Promise<PersonalityCompatibilityRule>;
    /**
     * 將之前的評估設為非活躍
     */
    private static deactivatePreviousAssessments;
    /**
     * 映射資料庫行到 PersonalityAssessment 物件
     */
    private static mapRowToAssessment;
    /**
     * 映射資料庫行到 PersonalityCompatibilityRule 物件
     */
    private static mapRowToCompatibilityRule;
}
export default PersonalityAssessmentModel;
//# sourceMappingURL=PersonalityAssessment.d.ts.map