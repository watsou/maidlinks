"use strict";
/**
 * 內容審核系統測試腳本
 * 測試訊息內容過濾、敏感詞檢測、聯繫方式阻擋等功能
 */
Object.defineProperty(exports, "__esModule", { value: true });
const ContentModerationService_1 = require("./services/ContentModerationService");
async function testContentModeration() {
    console.log('=== 內容審核系統測試 ===\n');
    // 測試 1: 電話號碼檢測
    console.log('測試 1: 電話號碼檢測');
    const phoneTests = [
        '我的電話是 +852 1234 5678',
        '聯絡我：91234567',
        '打給我 9123-4567',
        '電話：+86 138 1234 5678',
        '這是正常訊息，沒有電話'
    ];
    for (const text of phoneTests) {
        const result = ContentModerationService_1.ContentModerationService.detectContactInfo(text);
        console.log(`  輸入: "${text}"`);
        console.log(`  檢測結果: ${result.hasContactInfo ? '包含聯繫方式' : '正常'}`);
        if (result.hasContactInfo) {
            console.log(`  類型: ${result.detectedTypes.join(', ')}`);
            console.log(`  過濾後: "${result.blockedContent}"`);
        }
        console.log('');
    }
    // 測試 2: 電子郵件檢測
    console.log('\n測試 2: 電子郵件檢測');
    const emailTests = [
        '我的郵箱是 test@example.com',
        '聯絡我：john.doe@gmail.com',
        '發郵件到 contact@company.co.uk',
        '這是正常訊息'
    ];
    for (const text of emailTests) {
        const result = ContentModerationService_1.ContentModerationService.detectContactInfo(text);
        console.log(`  輸入: "${text}"`);
        console.log(`  檢測結果: ${result.hasContactInfo ? '包含聯繫方式' : '正常'}`);
        if (result.hasContactInfo) {
            console.log(`  類型: ${result.detectedTypes.join(', ')}`);
            console.log(`  過濾後: "${result.blockedContent}"`);
        }
        console.log('');
    }
    // 測試 3: Facebook 帳號檢測
    console.log('\n測試 3: Facebook 帳號檢測');
    const facebookTests = [
        '加我 Facebook: facebook.com/john.doe',
        '我的 FB: fb.me/testuser',
        '找我 @john_doe123',
        'fb: johndoe',
        '這是正常訊息'
    ];
    for (const text of facebookTests) {
        const result = ContentModerationService_1.ContentModerationService.detectContactInfo(text);
        console.log(`  輸入: "${text}"`);
        console.log(`  檢測結果: ${result.hasContactInfo ? '包含聯繫方式' : '正常'}`);
        if (result.hasContactInfo) {
            console.log(`  類型: ${result.detectedTypes.join(', ')}`);
            console.log(`  過濾後: "${result.blockedContent}"`);
        }
        console.log('');
    }
    // 測試 4: 多語言粗言穢語檢測
    console.log('\n測試 4: 多語言粗言穢語檢測');
    const profanityTests = [
        { text: '你這個幹什麼', lang: ['zh-TW'] },
        { text: 'This is fucking amazing', lang: ['en'] },
        { text: 'Kamu anjing!', lang: ['id'] },
        { text: 'Putang ina mo', lang: ['tl'] },
        { text: 'ไอ้เหี้ย', lang: ['th'] },
        { text: 'Đụ má', lang: ['vi'] },
        { text: '這是正常的訊息', lang: ['zh-TW'] }
    ];
    for (const test of profanityTests) {
        const result = ContentModerationService_1.ContentModerationService.detectProfanity(test.text, test.lang);
        console.log(`  輸入: "${test.text}" (語言: ${test.lang.join(', ')})`);
        console.log(`  檢測結果: ${result.hasProfanity ? '包含不雅用語' : '正常'}`);
        if (result.hasProfanity) {
            console.log(`  檢測到的詞: ${result.detectedWords.join(', ')}`);
            console.log(`  語言: ${result.detectedLanguages.join(', ')}`);
        }
        console.log('');
    }
    // 測試 5: 綜合內容審核
    console.log('\n測試 5: 綜合內容審核');
    const comprehensiveTests = [
        '你好，我想了解更多資訊',
        '我的電話是 +852 1234 5678，請聯絡我',
        '這個工作真他媽的好',
        '加我 Facebook: facebook.com/john 或打電話 91234567',
        'Email me at test@example.com'
    ];
    for (const text of comprehensiveTests) {
        const result = await ContentModerationService_1.ContentModerationService.moderateContent(text, ['zh-TW', 'en']);
        console.log(`  輸入: "${text}"`);
        console.log(`  是否允許: ${result.isAllowed ? '是' : '否'}`);
        if (!result.isAllowed) {
            console.log(`  違規類型: ${result.violations.join(', ')}`);
            console.log(`  過濾後: "${result.filteredContent}"`);
        }
        console.log('');
    }
    // 測試 6: 混合違規內容
    console.log('\n測試 6: 混合違規內容檢測');
    const mixedTest = '幹！我的電話是 91234567，加我 FB: facebook.com/test，郵箱 test@gmail.com';
    const mixedResult = await ContentModerationService_1.ContentModerationService.moderateContent(mixedTest, ['zh-TW', 'en']);
    console.log(`  輸入: "${mixedTest}"`);
    console.log(`  是否允許: ${mixedResult.isAllowed ? '是' : '否'}`);
    console.log(`  違規類型: ${mixedResult.violations.join(', ')}`);
    console.log(`  過濾後: "${mixedResult.filteredContent}"`);
    console.log(`  詳細資訊:`);
    console.log(`    - 聯繫方式: ${JSON.stringify(mixedResult.details.contactInfo)}`);
    console.log(`    - 粗言穢語: ${JSON.stringify(mixedResult.details.profanity)}`);
    console.log('');
    console.log('\n=== 測試完成 ===');
}
// 執行測試
testContentModeration().catch(error => {
    console.error('測試失敗:', error);
    process.exit(1);
});
//# sourceMappingURL=test-content-moderation.js.map