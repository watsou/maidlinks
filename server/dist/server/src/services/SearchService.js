"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SearchService = void 0;
const HelperProfile_1 = require("../models/HelperProfile");
class SearchService {
    // 搜尋外傭
    static async searchHelpers(criteria) {
        const page = criteria.page || 1;
        const limit = Math.min(criteria.limit || 20, 50);
        const offset = (page - 1) * limit;
        // 構建搜尋條件
        const searchCriteria = {
            nationality: criteria.nationality,
            ageRange: criteria.ageRange,
            experienceLevel: criteria.experienceLevel,
            skills: criteria.skills,
            languages: criteria.languages,
            minReplyRate: criteria.minReplyRate,
            limit,
            offset
        };
        // 如果有名字搜尋，需要特殊處理
        if (criteria.name) {
            // 這裡可以實作模糊搜尋邏輯
            // 暫時先用基本的搜尋
        }
        // 執行搜尋
        const helpers = await HelperProfile_1.HelperProfileModel.search(searchCriteria);
        // 計算總數（這裡簡化處理，實際應該有專門的計數查詢）
        const totalHelpers = await HelperProfile_1.HelperProfileModel.search({ ...searchCriteria, limit: 1000, offset: 0 });
        const total = totalHelpers.length;
        // 計算匹配分數並排序
        const results = helpers.map(helper => ({
            helper,
            matchScore: this.calculateMatchScore(criteria, helper)
        }));
        // 根據排序條件排序
        this.sortResults(results, criteria.sortBy || 'relevance');
        return {
            results,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
        };
    }
    // 計算匹配分數
    static calculateMatchScore(criteria, helper) {
        let score = 0;
        let totalWeight = 0;
        // 技能匹配 (權重: 40%)
        const skillWeight = 40;
        if (criteria.skills && criteria.skills.length > 0) {
            const matchedSkills = criteria.skills.filter(skill => helper.workExperience.skills.includes(skill));
            const skillScore = (matchedSkills.length / criteria.skills.length) * 100;
            score += skillScore * (skillWeight / 100);
            totalWeight += skillWeight;
        }
        // 經驗匹配 (權重: 30%)
        const experienceWeight = 30;
        if (criteria.experienceLevel) {
            let experienceScore = 0;
            const years = helper.workExperience.yearsOfExperience;
            switch (criteria.experienceLevel) {
                case 'beginner':
                    experienceScore = years <= 2 ? 100 : Math.max(0, 100 - (years - 2) * 20);
                    break;
                case 'intermediate':
                    experienceScore = years >= 2 && years <= 5 ? 100 :
                        years < 2 ? 50 + (years * 25) :
                            Math.max(0, 100 - (years - 5) * 15);
                    break;
                case 'experienced':
                    experienceScore = years >= 5 ? 100 : Math.max(0, years * 20);
                    break;
            }
            score += experienceScore * (experienceWeight / 100);
            totalWeight += experienceWeight;
        }
        // 語言匹配 (權重: 20%)
        const languageWeight = 20;
        if (criteria.languages && criteria.languages.length > 0) {
            const matchedLanguages = criteria.languages.filter(lang => helper.personalInfo.languages.includes(lang));
            const languageScore = (matchedLanguages.length / criteria.languages.length) * 100;
            score += languageScore * (languageWeight / 100);
            totalWeight += languageWeight;
        }
        // 回覆率 (權重: 10%)
        const replyRateWeight = 10;
        const replyRateScore = helper.replyRate;
        score += replyRateScore * (replyRateWeight / 100);
        totalWeight += replyRateWeight;
        // 認證狀態加分
        const verificationBonus = this.calculateVerificationBonus(helper.verificationStatus);
        score += verificationBonus;
        // 國籍匹配加分
        if (criteria.nationality && criteria.nationality.includes(helper.personalInfo.nationality)) {
            score += 5; // 5分加分
        }
        // 年齡範圍匹配加分
        if (criteria.ageRange) {
            const age = helper.personalInfo.age;
            if (age >= criteria.ageRange.min && age <= criteria.ageRange.max) {
                score += 3; // 3分加分
            }
        }
        // 確保分數在 0-100 範圍內
        return Math.min(100, Math.max(0, score));
    }
    // 計算認證狀態加分
    static calculateVerificationBonus(verificationStatus) {
        let bonus = 0;
        if (verificationStatus.identity)
            bonus += 2;
        if (verificationStatus.workExperience)
            bonus += 2;
        if (verificationStatus.references)
            bonus += 1;
        if (verificationStatus.backgroundCheck)
            bonus += 2;
        return bonus;
    }
    // 排序搜尋結果
    static sortResults(results, sortBy) {
        switch (sortBy) {
            case 'experience':
                results.sort((a, b) => b.helper.workExperience.yearsOfExperience - a.helper.workExperience.yearsOfExperience);
                break;
            case 'replyRate':
                results.sort((a, b) => b.helper.replyRate - a.helper.replyRate);
                break;
            case 'recent':
                // 假設有 updatedAt 欄位，這裡先用 userId 作為替代
                results.sort((a, b) => b.helper.userId.localeCompare(a.helper.userId));
                break;
            case 'relevance':
            default:
                // 按匹配分數排序，然後按認證狀態和回覆率
                results.sort((a, b) => {
                    if (a.matchScore !== b.matchScore) {
                        return b.matchScore - a.matchScore;
                    }
                    // 認證用戶優先
                    const aVerified = Object.values(a.helper.verificationStatus).some(Boolean);
                    const bVerified = Object.values(b.helper.verificationStatus).some(Boolean);
                    if (aVerified !== bVerified) {
                        return bVerified ? 1 : -1;
                    }
                    // 回覆率高的優先
                    return b.helper.replyRate - a.helper.replyRate;
                });
                break;
        }
    }
    // 獲取推薦外傭
    static async getFeaturedHelpers(limit = 10) {
        const helpers = await HelperProfile_1.HelperProfileModel.getFeatured(limit);
        return helpers.map(helper => ({
            helper,
            matchScore: this.calculateFeaturedScore(helper)
        }));
    }
    // 計算推薦分數
    static calculateFeaturedScore(helper) {
        let score = 0;
        // 基礎分數：回覆率
        score += helper.replyRate * 0.4;
        // 經驗加分
        score += Math.min(helper.workExperience.yearsOfExperience * 5, 25);
        // 認證加分
        const verificationCount = Object.values(helper.verificationStatus).filter(Boolean).length;
        score += verificationCount * 5;
        // 技能多樣性加分
        score += Math.min(helper.workExperience.skills.length * 2, 10);
        // 語言能力加分
        score += Math.min(helper.personalInfo.languages.length * 3, 15);
        // 照片完整性加分
        if (helper.photos.length > 0) {
            score += 5;
        }
        return Math.min(100, score);
    }
    // 獲取搜尋建議
    static async getSearchSuggestions(query) {
        // 這裡可以實作基於歷史搜尋、熱門關鍵字等的建議邏輯
        // 暫時返回一些基本建議
        const suggestions = [];
        // 基於技能的建議
        const skills = ['烹飪', '清潔', '照顧小孩', '照顧長者', '照顧寵物'];
        const matchedSkills = skills.filter(skill => skill.toLowerCase().includes(query.toLowerCase()));
        suggestions.push(...matchedSkills);
        // 基於國籍的建議
        const nationalities = ['菲律賓', '印尼', '緬甸', '泰國', '越南'];
        const matchedNationalities = nationalities.filter(nat => nat.toLowerCase().includes(query.toLowerCase()));
        suggestions.push(...matchedNationalities);
        return suggestions.slice(0, 5);
    }
    // 獲取篩選選項統計
    static async getFilterOptions() {
        // 這裡應該從資料庫統計實際的選項
        // 暫時返回預設選項
        return {
            nationalities: ['Philippines', 'Indonesia', 'Myanmar', 'Thailand', 'Vietnam', 'Sri Lanka'],
            skills: ['cooking', 'cleaning', 'childcare', 'eldercare', 'pet_care', 'gardening'],
            languages: ['zh-TW', 'en', 'id', 'th', 'vi', 'my', 'tl']
        };
    }
}
exports.SearchService = SearchService;
//# sourceMappingURL=SearchService.js.map