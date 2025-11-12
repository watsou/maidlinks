"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.testSubscriptionFunctionality = testSubscriptionFunctionality;
// 測試訂閱功能的簡單腳本
const SubscriptionService_1 = require("./services/SubscriptionService");
async function testSubscriptionFunctionality() {
    console.log('🧪 Testing Subscription Functionality...');
    try {
        // 測試 1: 獲取訂閱方案
        console.log('\n1. Testing getAvailablePlans...');
        const plans = await SubscriptionService_1.SubscriptionService.getAvailablePlans();
        console.log('✅ Plans retrieved:', plans.length);
        if (plans.length > 0) {
            console.log('Sample plan:', {
                name: plans[0].name,
                duration: plans[0].duration,
                price: plans[0].price,
                currency: plans[0].currency
            });
        }
        // 測試 2: 計算訂閱價格
        if (plans.length > 0) {
            console.log('\n2. Testing calculateSubscriptionPrice...');
            const pricing = await SubscriptionService_1.SubscriptionService.calculateSubscriptionPrice(plans[0], 0.1);
            console.log('✅ Pricing calculated:', pricing);
        }
        // 測試 3: 獲取訂閱統計
        console.log('\n3. Testing getSubscriptionStats...');
        const stats = await SubscriptionService_1.SubscriptionService.getSubscriptionStats();
        console.log('✅ Stats retrieved:', stats);
        console.log('\n🎉 All subscription tests passed!');
    }
    catch (error) {
        console.error('❌ Test failed:', error);
    }
}
// 如果直接執行此檔案，則運行測試
if (require.main === module) {
    testSubscriptionFunctionality()
        .then(() => {
        console.log('Test completed');
        process.exit(0);
    })
        .catch((error) => {
        console.error('Test failed:', error);
        process.exit(1);
    });
}
//# sourceMappingURL=test-subscription.js.map