import { HelperProfile, EmployerProfile, ExtendedHelperProfile, ExtendedEmployerProfile } from '@shared/types';
import PersonalityAssessmentModel from '../models/PersonalityAssessment';
import GeolocationModel from '../models/Geolocation';
import DynamicFormModel from '../models/DynamicForm';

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

export class EnhancedMatchingService {
  
  /**
   * 基礎匹配算法
   */
  static basicMatching: MatchingStrategy['basic'] = (employer, helper) => {
    let score = 0.5; // 基礎分數
    let totalWeight = 0;

    // 技能匹配 (40% 權重)
    const skillWeight = 0.4;
    const requiredSkills = employer.preferences.requiredSkills;
    const helperSkills = helper.workExperience.skills;
    
    if (requiredSkills.length > 0) {
      const matchedSkills = requiredSkills.filter(skill => 
        helperSkills.includes(skill)
      ).length;
      const skillScore = matchedSkills / requiredSkills.length;
      score += skillScore * skillWeight;
      totalWeight += skillWeight;
    }

    // 經驗等級匹配 (30% 權重)
    const experienceWeight = 0.3;
    const requiredLevel = employer.preferences.experienceLevel;
    const helperYears = helper.workExperience.yearsOfExperience;
    
    let experienceScore = 0;
    switch (requiredLevel) {
      case 'beginner':
        experienceScore = helperYears <= 2 ? 1 : Math.max(0, 1 - (helperYears - 2) * 0.1);
        break;
      case 'intermediate':
        experienceScore = helperYears >= 2 && helperYears <= 5 ? 1 : 
                         helperYears < 2 ? helperYears / 2 : 
                         Math.max(0, 1 - (helperYears - 5) * 0.05);
        break;
      case 'experienced':
        experienceScore = helperYears >= 5 ? 1 : helperYears / 5;
        break;
    }
    score += experienceScore * experienceWeight;
    totalWeight += experienceWeight;

    // 語言匹配 (20% 權重)
    const languageWeight = 0.2;
    const requiredLanguages = employer.preferences.languages;
    const helperLanguages = helper.personalInfo.languages;
    
    if (requiredLanguages.length > 0) {
      const matchedLanguages = requiredLanguages.filter(lang => 
        helperLanguages.includes(lang)
      ).length;
      const languageScore = matchedLanguages / requiredLanguages.length;
      score += languageScore * languageWeight;
      totalWeight += languageWeight;
    }

    // 回覆率加分 (10% 權重)
    const replyRateWeight = 0.1;
    const replyRateScore = helper.replyRate / 100; // 轉換為 0-1 範圍
    score += replyRateScore * replyRateWeight;
    totalWeight += replyRateWeight;

    // 正規化分數
    return totalWeight > 0 ? Math.min(1, Math.max(0, score)) : 0.5;
  };

  /**
   * 性格匹配增強
   */
  static personalityMatching: NonNullable<MatchingStrategy['withPersonality']> = (employer, helper) => {
    if (!employer.personalityPreferences || !helper.personalityType) {
      return 0; // 無性格資料時不加分
    }

    // 這裡可以實作複雜的性格匹配邏輯
    // 暫時使用簡化版本
    const preferredTypes = employer.personalityPreferences.preferredTypes as string[] || [];
    
    if (preferredTypes.includes(helper.personalityType)) {
      return 0.1; // 匹配偏好性格類型加 10%
    }

    return 0;
  };

  /**
   * 位置匹配增強
   */
  static locationMatching: NonNullable<MatchingStrategy['withLocation']> = (employer, helper) => {
    if (!employer.locationRequirements || !helper.preferredWorkLocations) {
      return 0;
    }

    const requiredLocations = employer.locationRequirements.preferredAreas as string[] || [];
    const helperLocations = helper.preferredWorkLocations;

    if (requiredLocations.length === 0 || helperLocations.length === 0) {
      return 0;
    }

    const matchedLocations = requiredLocations.filter(loc => 
      helperLocations.includes(loc)
    ).length;

    return matchedLocations > 0 ? 0.05 : 0; // 位置匹配加 5%
  };

  /**
   * 動態表單匹配增強
   */
  static dynamicFormMatching: NonNullable<MatchingStrategy['withDynamicForm']> = (employer, helper) => {
    if (!employer.dynamicFormData || !helper.dynamicFormData) {
      return 0;
    }

    const employerPrefs = employer.dynamicFormData;
    const helperData = helper.dynamicFormData;

    let matches = 0;
    let total = 0;

    for (const [key, value] of Object.entries(employerPrefs)) {
      if (helperData.hasOwnProperty(key)) {
        total++;
        if (Array.isArray(value) && Array.isArray(helperData[key])) {
          // 陣列比較
          const intersection = value.filter(v => helperData[key].includes(v));
          if (intersection.length > 0) matches++;
        } else if (helperData[key] === value) {
          // 直接比較
          matches++;
        }
      }
    }

    return total > 0 ? (matches / total) * 0.1 : 0; // 最多加 10%
  };

  /**
   * 執行增強匹配
   */
  static async performEnhancedMatching(
    employerId: string,
    helpers: HelperProfile[]
  ): Promise<EnhancedMatchResult[]> {
    // 獲取僱主的擴展檔案資料
    const [employerPersonality, employerLocation, employerDynamicData] = await Promise.all([
      PersonalityAssessmentModel.getLatestByUserId(employerId),
      GeolocationModel.getUserCurrentLocation(employerId),
      DynamicFormModel.getUserFormData(employerId, 'employer_preferences')
    ]);

    const extendedEmployer: ExtendedEmployerProfile = {
      userId: employerId,
      preferences: { requiredSkills: [], experienceLevel: 'intermediate', languages: [] }, // 這裡應該從實際資料獲取
      contactHistory: [],
      personalityPreferences: employerPersonality ? {
        personalityType: employerPersonality.personalityType,
        preferredTypes: [] // 可以從動態表單或偏好設定獲取
      } : undefined,
      locationRequirements: employerLocation ? {
        preferredAreas: [employerLocation.city, employerLocation.region].filter(Boolean)
      } : undefined,
      dynamicFormData: employerDynamicData
    };

    const results: EnhancedMatchResult[] = [];

    for (const helper of helpers) {
      // 獲取外傭的擴展資料
      const [helperPersonality, helperLocation, helperDynamicData] = await Promise.all([
        PersonalityAssessmentModel.getLatestByUserId(helper.userId),
        GeolocationModel.getUserCurrentLocation(helper.userId),
        DynamicFormModel.getUserFormData(helper.userId, 'helper_profile')
      ]);

      const extendedHelper: ExtendedHelperProfile = {
        ...helper,
        personalityType: helperPersonality?.personalityType,
        personalityTraits: helperPersonality?.traits,
        preferredWorkLocations: helperLocation ? [helperLocation.city, helperLocation.region].filter(Boolean) as string[] : [],
        dynamicFormData: helperDynamicData
      };

      // 計算各項分數
      const baseScore = this.basicMatching(extendedEmployer, helper);
      const personalityBonus = this.personalityMatching(extendedEmployer, extendedHelper);
      const locationBonus = this.locationMatching(extendedEmployer, extendedHelper);
      const dynamicFormBonus = this.dynamicFormMatching(extendedEmployer, extendedHelper);

      const totalScore = Math.min(1, Math.max(0, 
        baseScore + personalityBonus + locationBonus + dynamicFormBonus
      ));

      // 生成推薦建議
      const recommendations: string[] = [];
      
      if (personalityBonus > 0) {
        recommendations.push('性格類型匹配，工作配合度高');
      }
      
      if (locationBonus > 0) {
        recommendations.push('工作地點便利，通勤時間短');
      }
      
      if (dynamicFormBonus > 0.05) {
        recommendations.push('特殊需求高度匹配');
      }
      
      if (helper.replyRate > 80) {
        recommendations.push('回覆率高，溝通積極');
      }
      
      if (helper.verificationStatus.identity && helper.verificationStatus.workExperience) {
        recommendations.push('身份和經驗已驗證，可信度高');
      }

      results.push({
        helper: extendedHelper,
        baseScore,
        personalityBonus,
        locationBonus,
        dynamicFormBonus,
        totalScore,
        recommendations
      });
    }

    // 按總分排序
    return results.sort((a, b) => b.totalScore - a.totalScore);
  }

  /**
   * 獲取匹配解釋
   */
  static getMatchExplanation(result: EnhancedMatchResult): string {
    const explanations: string[] = [];
    
    explanations.push(`基礎匹配分數: ${(result.baseScore * 100).toFixed(1)}%`);
    
    if (result.personalityBonus > 0) {
      explanations.push(`性格相容性加分: +${(result.personalityBonus * 100).toFixed(1)}%`);
    }
    
    if (result.locationBonus > 0) {
      explanations.push(`地理位置加分: +${(result.locationBonus * 100).toFixed(1)}%`);
    }
    
    if (result.dynamicFormBonus > 0) {
      explanations.push(`特殊需求匹配加分: +${(result.dynamicFormBonus * 100).toFixed(1)}%`);
    }
    
    explanations.push(`總匹配度: ${(result.totalScore * 100).toFixed(1)}%`);
    
    return explanations.join('\n');
  }
}

export default EnhancedMatchingService;