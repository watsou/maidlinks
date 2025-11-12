"use strict";
/**
 * 測試聯繫方式解鎖功能
 *
 * 這個檔案用於測試聯繫方式解鎖的核心功能，包括：
 * 1. 解鎖外傭聯繫方式
 * 2. 檢查解鎖狀態
 * 3. 獲取已解鎖的聯繫方式列表
 * 4. 處理訂閱到期
 * 5. 發送續費提醒
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.testContactUnlockFunctionality = testContactUnlockFunctionality;
exports.testScheduledTasks = testScheduledTasks;
exports.runAllTests = runAllTests;
const ContactUnlockService_1 = require("./services/ContactUnlockService");
const ScheduledTaskService_1 = require("./services/ScheduledTaskService");
// 模擬測試資料
const mockEmployerId = 'employer-123';
const mockHelperId = 'helper-456';
const mockSubscriptionId = 'subscription-789';
async function testContactUnlockFunctionality() {
    console.log('🧪 開始測試聯繫方式解鎖功能...\n');
    try {
        // 測試 1: 解鎖聯繫方式
        console.log('📞 測試 1: 解鎖聯繫方式');
        const unlockResult = await ContactUnlockService_1.ContactUnlockService.unlockContact(mockEmployerId, mockHelperId, 'phone');
        console.log('解鎖結果:', {
            success: unlockResult.success,
            message: unlockResult.message,
            hasContactInfo: !!unlockResult.contactInfo
        });
        // 測試 2: 檢查解鎖狀態
        console.log('\n🔍 測試 2: 檢查解鎖狀態');
        const isUnlocked = await ContactUnlockService_1.ContactUnlockService.isContactUnlocked(mockEmployerId, mockHelperId);
        console.log('解鎖狀態:', isUnlocked);
        // 測試 3: 獲取聯繫方式資訊
        console.log('\n📋 測試 3: 獲取聯繫方式資訊');
        const contactInfo = await ContactUnlockService_1.ContactUnlockService.getHelperContactInfo(mockEmployerId, mockHelperId);
        console.log('聯繫方式資訊:', {
            isUnlocked: contactInfo.isUnlocked,
            hasPhone: !!contactInfo.phoneNumber,
            hasEmail: !!contactInfo.email,
            subscriptionEndDate: contactInfo.subscriptionEndDate
        });
        // 測試 4: 獲取已解鎖聯繫方式列表
        console.log('\n📝 測試 4: 獲取已解鎖聯繫方式列表');
        const unlockedContacts = await ContactUnlockService_1.ContactUnlockService.getUnlockedContacts(mockEmployerId, 10);
        console.log('已解鎖聯繫方式:', {
            totalContacts: unlockedContacts.contacts.length,
            total: unlockedContacts.total,
            hasMore: unlockedContacts.hasMore
        });
        // 測試 5: 獲取解鎖統計
        console.log('\n📊 測試 5: 獲取解鎖統計');
        const stats = await ContactUnlockService_1.ContactUnlockService.getUnlockStats(mockEmployerId);
        console.log('解鎖統計:', {
            totalUnlocks: stats.totalUnlocks,
            activeUnlocks: stats.activeUnlocks,
            unlocksByMethod: stats.unlocksByMethod,
            remainingUnlocks: stats.remainingUnlocks
        });
        // 測試 6: 批量檢查解鎖狀態
        console.log('\n🔄 測試 6: 批量檢查解鎖狀態');
        const multipleStatus = await ContactUnlockService_1.ContactUnlockService.checkMultipleUnlockStatus(mockEmployerId, [mockHelperId, 'helper-999', 'helper-888']);
        console.log('批量解鎖狀態:', multipleStatus);
        // 測試 7: 處理訂閱到期
        console.log('\n⏰ 測試 7: 處理訂閱到期');
        const expiryResult = await ContactUnlockService_1.ContactUnlockService.handleSubscriptionExpiry();
        console.log('訂閱到期處理結果:', {
            deactivatedCount: expiryResult.deactivatedCount,
            affectedEmployersCount: expiryResult.affectedEmployers.length
        });
        // 測試 8: 發送續費提醒
        console.log('\n📧 測試 8: 發送續費提醒');
        const reminderResult = await ContactUnlockService_1.ContactUnlockService.sendRenewalReminders();
        console.log('續費提醒結果:', {
            remindersSent: reminderResult.remindersSent,
            errors: reminderResult.errors
        });
        console.log('\n✅ 所有測試完成！');
    }
    catch (error) {
        console.error('❌ 測試過程中發生錯誤:', error);
    }
}
async function testScheduledTasks() {
    console.log('\n🕐 開始測試定期任務功能...\n');
    try {
        // 測試定期任務狀態
        console.log('📊 測試 1: 獲取定期任務狀態');
        const status = ScheduledTaskService_1.ScheduledTaskService.getStatus();
        console.log('定期任務狀態:', status);
        // 測試手動執行特定任務
        console.log('\n🔧 測試 2: 手動執行特定任務');
        const tasks = [
            'processExpiredSubscriptions',
            'processExpiredContactUnlocks',
            'sendRenewalReminders'
        ];
        for (const taskName of tasks) {
            console.log(`\n執行任務: ${taskName}`);
            const result = await ScheduledTaskService_1.ScheduledTaskService.runSpecificTask(taskName);
            console.log('執行結果:', {
                success: result.success,
                message: result.message,
                hasResult: !!result.result
            });
        }
        // 測試執行所有定期任務
        console.log('\n🚀 測試 3: 執行所有定期任務');
        await ScheduledTaskService_1.ScheduledTaskService.runScheduledTasks();
        console.log('所有定期任務執行完成');
        console.log('\n✅ 定期任務測試完成！');
    }
    catch (error) {
        console.error('❌ 定期任務測試過程中發生錯誤:', error);
    }
}
// 主測試函數
async function runAllTests() {
    console.log('🎯 聯繫方式解鎖功能測試開始\n');
    console.log('='.repeat(50));
    await testContactUnlockFunctionality();
    console.log('\n' + '='.repeat(50));
    await testScheduledTasks();
    console.log('\n' + '='.repeat(50));
    console.log('🎉 所有測試完成！');
}
// 如果直接執行此檔案，則運行測試
if (require.main === module) {
    runAllTests().catch(console.error);
}
//# sourceMappingURL=test-contact-unlock.js.map