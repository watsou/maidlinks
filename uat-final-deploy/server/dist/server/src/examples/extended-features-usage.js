"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.runExtendedFeaturesExamples = runExtendedFeaturesExamples;
const ExtendedFeaturesService_1 = __importDefault(require("../services/ExtendedFeaturesService"));
const DynamicForm_1 = __importDefault(require("../models/DynamicForm"));
/**
 * 擴展功能使用範例
 * 展示如何使用 AI 性格分析、動態表單、多語言和地理定位功能
 */
// ==================== AI 性格分析範例 ====================
async function personalityAssessmentExample() {
    console.log('🧠 AI 性格分析功能範例');
    // 1. 為外傭創建 MBTI 性格評估
    const helperUserId = 'helper-user-123';
    const assessment = await ExtendedFeaturesService_1.default.createPersonalityAssessment(helperUserId, {
        assessmentType: 'mbti',
        personalityType: 'ESFJ', // 外向、感覺、情感、判斷
        traits: {
            extraversion: 0.8,
            sensing: 0.7,
            feeling: 0.9,
            judging: 0.8
        }
    });
    console.log('✅ 外傭性格評估已創建:', assessment.personalityType);
    // 2. 為僱主創建性格評估
    const employerUserId = 'employer-user-456';
    await ExtendedFeaturesService_1.default.createPersonalityAssessment(employerUserId, {
        assessmentType: 'mbti',
        personalityType: 'ISTJ', // 內向、感覺、思考、判斷
        traits: {
            extraversion: 0.3,
            sensing: 0.8,
            thinking: 0.7,
            judging: 0.9
        }
    });
    // 3. 獲取性格匹配建議
    const matchAdvice = await ExtendedFeaturesService_1.default.getPersonalityMatchAdvice(employerUserId, helperUserId);
    if (matchAdvice) {
        console.log('🎯 性格匹配分析:');
        console.log(`相容性分數: ${matchAdvice.compatibilityScore}`);
        console.log(`描述: ${matchAdvice.description}`);
        console.log(`工作建議: ${matchAdvice.workingTips}`);
    }
}
// ==================== 動態表單範例 ====================
async function dynamicFormExample() {
    console.log('📝 動態表單功能範例');
    // 1. 創建外傭專用的動態表單
    const helperForm = await ExtendedFeaturesService_1.default.createDynamicForm({
        formName: '外傭詳細資料表',
        formType: 'helper_profile',
        targetUserType: 'helper'
    }, [
        {
            fieldName: 'cooking_specialty',
            fieldType: 'multiselect',
            fieldLabel: {
                'zh-TW': '烹飪專長',
                'en-US': 'Cooking Specialty',
                'id-ID': 'Keahlian Memasak'
            },
            fieldOptions: {
                options: ['chinese', 'western', 'indonesian', 'thai', 'vegetarian']
            },
            isRequired: false,
            displayOrder: 1
        },
        {
            fieldName: 'pet_experience',
            fieldType: 'radio',
            fieldLabel: {
                'zh-TW': '寵物照顧經驗',
                'en-US': 'Pet Care Experience',
                'id-ID': 'Pengalaman Merawat Hewan'
            },
            fieldOptions: {
                options: ['none', 'basic', 'experienced', 'professional']
            },
            isRequired: true,
            displayOrder: 2
        },
        {
            fieldName: 'work_schedule_preference',
            fieldType: 'checkbox',
            fieldLabel: {
                'zh-TW': '工作時間偏好',
                'en-US': 'Work Schedule Preference',
                'id-ID': 'Preferensi Jadwal Kerja'
            },
            fieldOptions: {
                options: ['morning', 'afternoon', 'evening', 'weekend', 'overnight']
            },
            isRequired: false,
            displayOrder: 3
        }
    ]);
    console.log('✅ 動態表單已創建:', helperForm.formName);
    // 2. 外傭填寫表單
    const helperUserId = 'helper-user-123';
    const responses = await ExtendedFeaturesService_1.default.submitDynamicFormResponses(helperUserId, helperForm.id, {
        cooking_specialty: ['chinese', 'western'],
        pet_experience: 'experienced',
        work_schedule_preference: ['morning', 'afternoon', 'weekend']
    });
    console.log(`✅ 表單回答已提交，共 ${responses.length} 個回答`);
    // 3. 獲取用戶的表單資料
    const userData = await DynamicForm_1.default.getUserFormData(helperUserId, 'helper_profile');
    console.log('📊 用戶表單資料:', userData);
}
// ==================== 多語言內容範例 ====================
async function multilingualContentExample() {
    console.log('🌍 多語言內容功能範例');
    // 1. 創建多語言內容
    await ExtendedFeaturesService_1.default.createMultilingualContent([
        {
            contentKey: 'skill.pet_care',
            contentType: 'option',
            translations: {
                'zh-TW': '寵物照顧',
                'en-US': 'Pet Care',
                'id-ID': 'Perawatan Hewan',
                'th-TH': 'การดูแลสัตว์เลี้ยง'
            }
        },
        {
            contentKey: 'message.welcome',
            contentType: 'message',
            translations: {
                'zh-TW': '歡迎使用外傭中介平台',
                'en-US': 'Welcome to Domestic Helper Platform',
                'id-ID': 'Selamat datang di Platform Pembantu Rumah Tangga'
            }
        }
    ]);
    console.log('✅ 多語言內容已創建');
    // 2. 設定用戶語言偏好
    const userId = 'user-789';
    await ExtendedFeaturesService_1.default.setUserLanguage(userId, 'id-ID', 'en-US');
    console.log('✅ 用戶語言偏好已設定為印尼文，回退語言為英文');
    // 3. 獲取本地化內容
    const localizedContent = await ExtendedFeaturesService_1.default.getLocalizedContent(userId, ['skill.pet_care', 'message.welcome', 'skill.cooking']);
    console.log('🌐 本地化內容:', localizedContent);
}
// ==================== 地理定位範例 ====================
async function geolocationExample() {
    console.log('📍 地理定位功能範例');
    const userId = 'user-789';
    const ipAddress = '203.198.7.66'; // 香港 IP 範例
    // 1. 記錄 IP 地理定位
    const ipRecord = await ExtendedFeaturesService_1.default.recordUserIPLocation(userId, ipAddress, {
        countryCode: 'HK',
        countryName: 'Hong Kong',
        region: 'Hong Kong',
        city: 'Hong Kong',
        latitude: 22.3193,
        longitude: 114.1694,
        timezone: 'Asia/Hong_Kong',
        isp: 'PCCW Limited'
    });
    console.log('✅ IP 地理定位已記錄:', ipRecord.city);
    // 2. 更新用戶當前位置
    const locationRecord = await ExtendedFeaturesService_1.default.updateUserCurrentLocation(userId, {
        locationType: 'ip_based',
        countryCode: 'HK',
        region: 'Hong Kong',
        city: 'Hong Kong',
        latitude: 22.3193,
        longitude: 114.1694,
        accuracyLevel: 'city',
        confidenceScore: 0.85,
        sourceInfo: {
            method: 'ip_geolocation',
            provider: 'maxmind',
            ip: ipAddress
        }
    });
    console.log('✅ 用戶當前位置已更新');
    // 3. 檢測可疑活動
    const suspiciousActivity = await ExtendedFeaturesService_1.default.detectSuspiciousActivity(userId);
    if (suspiciousActivity.isSuspicious) {
        console.log('⚠️ 檢測到可疑活動:');
        suspiciousActivity.reasons.forEach(reason => console.log(`  - ${reason}`));
        console.log('建議採取的行動:');
        suspiciousActivity.recommendedActions.forEach(action => console.log(`  - ${action}`));
    }
    else {
        console.log('✅ 未檢測到可疑活動');
    }
}
// ==================== 整合功能範例 ====================
async function integratedFeaturesExample() {
    console.log('🔗 整合功能範例');
    const employerUserId = 'employer-user-456';
    const helperUserId = 'helper-user-123';
    // 1. 獲取用戶完整擴展檔案
    const helperExtendedProfile = await ExtendedFeaturesService_1.default.getUserExtendedProfile(helperUserId);
    console.log('👤 外傭擴展檔案:');
    console.log(`性格類型: ${helperExtendedProfile.personalityAssessment?.personalityType || '未評估'}`);
    console.log(`動態表單資料: ${Object.keys(helperExtendedProfile.dynamicFormData).length} 個欄位`);
    console.log(`偏好語言: ${helperExtendedProfile.languagePreference?.preferredLanguage || '未設定'}`);
    console.log(`當前位置: ${helperExtendedProfile.currentLocation?.city || '未知'}`);
    // 2. 智能匹配增強
    const enhancedMatches = await ExtendedFeaturesService_1.default.enhancedMatching(employerUserId, [helperUserId]);
    const enhancedMatch = enhancedMatches[0] || {};
    console.log('🎯 智能匹配結果:');
    console.log(`基礎匹配分數: ${enhancedMatch.baseMatchScore.toFixed(2)}`);
    console.log(`性格加分: ${enhancedMatch.personalityBonus.toFixed(2)}`);
    console.log(`位置加分: ${enhancedMatch.locationBonus.toFixed(2)}`);
    console.log(`動態表單加分: ${enhancedMatch.dynamicFormBonus.toFixed(2)}`);
    console.log(`總分: ${enhancedMatch.totalScore.toFixed(2)}`);
    if (enhancedMatch.recommendations.length > 0) {
        console.log('💡 推薦建議:');
        enhancedMatch.recommendations.forEach((rec) => console.log(`  - ${rec}`));
    }
}
// ==================== 主要執行函數 ====================
async function runExtendedFeaturesExamples() {
    try {
        console.log('🚀 開始執行擴展功能範例...\n');
        await personalityAssessmentExample();
        console.log('\n' + '='.repeat(50) + '\n');
        await dynamicFormExample();
        console.log('\n' + '='.repeat(50) + '\n');
        await multilingualContentExample();
        console.log('\n' + '='.repeat(50) + '\n');
        await geolocationExample();
        console.log('\n' + '='.repeat(50) + '\n');
        await integratedFeaturesExample();
        console.log('\n🎉 所有擴展功能範例執行完成！');
    }
    catch (error) {
        console.error('❌ 執行範例時發生錯誤:', error);
    }
}
// 如果直接執行此檔案
if (require.main === module) {
    runExtendedFeaturesExamples();
}
//# sourceMappingURL=extended-features-usage.js.map