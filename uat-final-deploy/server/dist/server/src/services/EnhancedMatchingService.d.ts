import { HelperProfile, EmployerProfile, ExtendedHelperProfile, ExtendedEmployerProfile } from '@shared/types';
export interface MatchingStrategy {
    basic: (employer: EmployerProfile, helper: HelperProfile) => number;
    withPersonality?: (employer: ExtendedEmployerProfile, helper: ExtendedHelperProfile) => number;
    withLocation?: (employer: ExtendedEmployerProfile, helper: ExtendedHelperProfile) => number;
    withDynamicForm?: (employer: ExtendedEmployerProfile, helper: ExtendedHelperProfile) => number;
}
export interface EnhancedMatchResult {
    helper: ExtendedHelperProfile;
    baseScore: number;
    personalityBonus: number;
    locationBonus: number;
    dynamicFormBonus: number;
    totalScore: number;
    recommendations: string[];
}
export declare class EnhancedMatchingService {
    /**
     * 基礎匹配算法
     */
    static basicMatching: MatchingStrategy['basic'];
    /**
     * 性格匹配增強
     */
    static personalityMatching: NonNullable<MatchingStrategy['withPersonality']>;
    /**
     * 位置匹配增強
     */
    static locationMatching: NonNullable<MatchingStrategy['withLocation']>;
    /**
     * 動態表單匹配增強
     */
    static dynamicFormMatching: NonNullable<MatchingStrategy['withDynamicForm']>;
    /**
     * 執行增強匹配
     */
    static performEnhancedMatching(employerId: string, helpers: HelperProfile[]): Promise<EnhancedMatchResult[]>;
    /**
     * 獲取匹配解釋
     */
    static getMatchExplanation(result: EnhancedMatchResult): string;
}
export default EnhancedMatchingService;
//# sourceMappingURL=EnhancedMatchingService.d.ts.map