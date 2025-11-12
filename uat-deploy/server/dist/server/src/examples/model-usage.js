"use strict";
/**
 * 資料模型使用範例
 *
 * 這個檔案展示如何使用我們建立的資料模型
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.createUserExample = createUserExample;
exports.searchHelpersExample = searchHelpersExample;
exports.updateUserExample = updateUserExample;
exports.contactManagementExample = contactManagementExample;
exports.validationExample = validationExample;
exports.runModelExamples = runModelExamples;
const models_1 = require("../models");
// 範例：建立新用戶和檔案
async function createUserExample() {
    try {
        // 1. 建立外傭用戶
        const helperUser = await models_1.UserModel.create({
            phoneNumber: '+852 1234 5678',
            userType: 'helper'
        });
        console.log('外傭用戶已建立:', models_1.UserModel.serialize(helperUser));
        // 2. 建立外傭檔案
        const helperProfile = await models_1.HelperProfileModel.create({
            userId: helperUser.id,
            name: 'Maria Santos',
            age: 28,
            nationality: 'Philippines',
            languages: ['zh-TW', 'en', 'tl'],
            yearsOfExperience: 3,
            skills: ['cooking', 'cleaning', 'childcare'],
            bio: '我是一位有經驗的外傭，擅長照顧小孩和家務清潔。',
            hourlyRate: 60,
            availability: '週一到週五，早上8點到下午6點'
        });
        console.log('外傭檔案已建立:', models_1.HelperProfileModel.serialize(helperProfile));
        // 3. 建立僱主用戶
        const employerUser = await models_1.UserModel.create({
            phoneNumber: '+852 9876 5432',
            userType: 'employer'
        });
        console.log('僱主用戶已建立:', models_1.UserModel.serialize(employerUser));
        // 4. 建立僱主檔案
        const employerProfile = await models_1.EmployerProfileModel.create({
            userId: employerUser.id,
            preferences: {
                requiredSkills: ['cooking', 'childcare'],
                experienceLevel: 'intermediate',
                languages: ['zh-TW', 'en'],
                helperNationality: ['Philippines', 'Indonesia']
            }
        });
        console.log('僱主檔案已建立:', models_1.EmployerProfileModel.serialize(employerProfile));
        return {
            helperUser,
            helperProfile,
            employerUser,
            employerProfile
        };
    }
    catch (error) {
        console.error('建立用戶時發生錯誤:', error);
        throw error;
    }
}
// 範例：搜尋外傭
async function searchHelpersExample() {
    try {
        const searchResults = await models_1.HelperProfileModel.search({
            nationality: ['Philippines'],
            ageRange: { min: 25, max: 35 },
            experienceLevel: 'intermediate',
            skills: ['cooking', 'childcare'],
            languages: ['zh-TW'],
            minReplyRate: 80,
            limit: 10
        });
        console.log(`找到 ${searchResults.length} 位符合條件的外傭:`);
        searchResults.forEach((helper, index) => {
            console.log(`${index + 1}. ${helper.personalInfo.name}`);
            console.log(`   國籍: ${helper.personalInfo.nationality}`);
            console.log(`   年齡: ${helper.personalInfo.age}`);
            console.log(`   經驗: ${helper.workExperience.yearsOfExperience} 年`);
            console.log(`   技能: ${helper.workExperience.skills.join(', ')}`);
            console.log(`   回覆率: ${helper.replyRate}%`);
            console.log(`   檔案完整度: ${models_1.HelperProfileModel.calculateProfileCompleteness(helper)}%`);
            console.log('---');
        });
        return searchResults;
    }
    catch (error) {
        console.error('搜尋外傭時發生錯誤:', error);
        throw error;
    }
}
// 範例：更新用戶資訊
async function updateUserExample(userId) {
    try {
        // 更新用戶驗證狀態
        const updatedUser = await models_1.UserModel.update(userId, {
            isVerified: true
        });
        if (updatedUser) {
            console.log('用戶已驗證:', models_1.UserModel.serialize(updatedUser));
            // 更新最後登入時間
            await models_1.UserModel.updateLastLogin(userId);
            console.log('最後登入時間已更新');
        }
        return updatedUser;
    }
    catch (error) {
        console.error('更新用戶時發生錯誤:', error);
        throw error;
    }
}
// 範例：聯繫記錄管理
async function contactManagementExample(employerId, helperId) {
    try {
        // 新增聯繫記錄
        const contactRecord = await models_1.EmployerProfileModel.addContactRecord(employerId, helperId);
        console.log('聯繫記錄已建立:', contactRecord);
        // 更新聯繫狀態
        await models_1.EmployerProfileModel.updateContactStatus(employerId, helperId, 'replied');
        console.log('聯繫狀態已更新為已回覆');
        // 獲取聯繫歷史
        const contactHistory = await models_1.EmployerProfileModel.getContactHistory(employerId);
        console.log(`僱主有 ${contactHistory.length} 筆聯繫記錄`);
        // 獲取僱主統計
        const stats = await models_1.EmployerProfileModel.getStats(employerId);
        console.log('僱主統計:', stats);
        return { contactRecord, contactHistory, stats };
    }
    catch (error) {
        console.error('管理聯繫記錄時發生錯誤:', error);
        throw error;
    }
}
// 範例：資料驗證
function validationExample() {
    try {
        // 驗證用戶資料
        models_1.UserModel.validateUserData({
            phoneNumber: '+852 1234 5678',
            userType: 'employer'
        });
        console.log('用戶資料驗證通過');
        // 驗證外傭檔案資料
        models_1.HelperProfileModel.validateProfileData({
            personalInfo: {
                name: 'Maria Santos',
                age: 28,
                nationality: 'Philippines',
                languages: ['zh-TW', 'en']
            },
            workExperience: {
                yearsOfExperience: 3,
                skills: ['cooking', 'cleaning'],
                previousJobs: []
            }
        });
        console.log('外傭檔案資料驗證通過');
        // 驗證僱主偏好設定
        models_1.EmployerProfileModel.validateProfileData({
            preferences: {
                requiredSkills: ['cooking'],
                experienceLevel: 'intermediate',
                languages: ['zh-TW']
            }
        });
        console.log('僱主偏好設定驗證通過');
    }
    catch (error) {
        console.error('資料驗證失敗:', error);
        throw error;
    }
}
// 主要執行函數
async function runModelExamples() {
    console.log('=== 資料模型使用範例 ===\n');
    try {
        // 1. 資料驗證範例
        console.log('1. 資料驗證範例');
        validationExample();
        console.log('✅ 資料驗證完成\n');
        // 2. 建立用戶範例
        console.log('2. 建立用戶和檔案範例');
        const users = await createUserExample();
        console.log('✅ 用戶建立完成\n');
        // 3. 搜尋外傭範例
        console.log('3. 搜尋外傭範例');
        await searchHelpersExample();
        console.log('✅ 搜尋完成\n');
        // 4. 更新用戶範例
        console.log('4. 更新用戶範例');
        await updateUserExample(users.helperUser.id);
        console.log('✅ 用戶更新完成\n');
        // 5. 聯繫管理範例
        console.log('5. 聯繫管理範例');
        await contactManagementExample(users.employerUser.id, users.helperUser.id);
        console.log('✅ 聯繫管理完成\n');
        console.log('🎉 所有範例執行完成！');
    }
    catch (error) {
        console.error('❌ 範例執行失敗:', error);
    }
}
// 如果直接執行此檔案，則運行範例
if (require.main === module) {
    runModelExamples();
}
//# sourceMappingURL=model-usage.js.map