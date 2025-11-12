"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = require("./config/database");
const User_1 = require("./models/User");
const Subscription_1 = require("./models/Subscription");
const MessagingService_1 = require("./services/MessagingService");
async function testMessageLimits() {
    console.log('🧪 測試訂閱制訊息限制系統\n');
    try {
        const messagingService = new MessagingService_1.MessagingService();
        // 1. 創建測試用戶
        console.log('1️⃣ 創建測試用戶...');
        const employerPhone = `+852${Date.now().toString().slice(-8)}`;
        const helperPhone = `+852${(Date.now() + 1).toString().slice(-8)}`;
        const employer = await User_1.UserModel.create({
            phoneNumber: employerPhone,
            userType: 'employer',
            isVerified: true
        });
        const helper = await User_1.UserModel.create({
            phoneNumber: helperPhone,
            userType: 'helper',
            isVerified: true
        });
        console.log(`✅ 僱主 ID: ${employer.id}`);
        console.log(`✅ 外傭 ID: ${helper.id}\n`);
        // 2. 測試未訂閱僱主的訊息限制
        console.log('2️⃣ 測試未訂閱僱主的訊息限制...');
        // 檢查初始狀態
        let status = await messagingService.getConversationStatus(employer.id, helper.id);
        console.log(`初始狀態: 已發送 ${status.messageCount}/3 訊息, 剩餘 ${status.remainingMessages} 次`);
        console.log(`有訂閱: ${status.hasSubscription}, 可繼續發送: ${status.canSendMore}\n`);
        // 發送第 1 條訊息（不包含數字）
        console.log('發送第 1 條訊息（不包含數字）...');
        try {
            const msg1 = await messagingService.sendMessage(employer.id, helper.id, 'Hello, I am interested in your profile.');
            console.log(`✅ 訊息 1 發送成功: ${msg1.id}`);
            status = await messagingService.getConversationStatus(employer.id, helper.id);
            console.log(`狀態: 已發送 ${status.messageCount}/3 訊息, 剩餘 ${status.remainingMessages} 次\n`);
        }
        catch (error) {
            console.log(`❌ 訊息 1 發送失敗: ${error.message}\n`);
        }
        // 嘗試發送包含數字的訊息（應該被拒絕）
        console.log('嘗試發送包含阿拉伯數字的訊息...');
        try {
            await messagingService.sendMessage(employer.id, helper.id, 'My phone number is 12345678');
            console.log(`❌ 不應該成功！\n`);
        }
        catch (error) {
            console.log(`✅ 正確拒絕: ${error.message}\n`);
        }
        // 嘗試發送包含中文數字的訊息（應該被拒絕）
        console.log('嘗試發送包含中文數字的訊息...');
        try {
            await messagingService.sendMessage(employer.id, helper.id, '我的電話是九龍一二三四');
            console.log(`❌ 不應該成功！\n`);
        }
        catch (error) {
            console.log(`✅ 正確拒絕: ${error.message}\n`);
        }
        // 發送第 2 條訊息（不包含數字）
        console.log('發送第 2 條訊息（不包含數字）...');
        try {
            const msg2 = await messagingService.sendMessage(employer.id, helper.id, 'Can you tell me more about your experience?');
            console.log(`✅ 訊息 2 發送成功: ${msg2.id}`);
            status = await messagingService.getConversationStatus(employer.id, helper.id);
            console.log(`狀態: 已發送 ${status.messageCount}/3 訊息, 剩餘 ${status.remainingMessages} 次\n`);
        }
        catch (error) {
            console.log(`❌ 訊息 2 發送失敗: ${error.message}\n`);
        }
        // 發送第 3 條訊息（不包含數字）
        console.log('發送第 3 條訊息（不包含數字）...');
        try {
            const msg3 = await messagingService.sendMessage(employer.id, helper.id, 'When are you available for an interview?');
            console.log(`✅ 訊息 3 發送成功: ${msg3.id}`);
            status = await messagingService.getConversationStatus(employer.id, helper.id);
            console.log(`狀態: 已發送 ${status.messageCount}/3 訊息, 剩餘 ${status.remainingMessages} 次\n`);
        }
        catch (error) {
            console.log(`❌ 訊息 3 發送失敗: ${error.message}\n`);
        }
        // 嘗試發送第 4 條訊息（應該被拒絕）
        console.log('嘗試發送第 4 條訊息（應該達到限制）...');
        try {
            await messagingService.sendMessage(employer.id, helper.id, 'This is the fourth message.');
            console.log(`❌ 不應該成功！\n`);
        }
        catch (error) {
            console.log(`✅ 正確拒絕: ${error.message}\n`);
        }
        // 3. 測試外傭回覆（內容應該被屏蔽）
        console.log('3️⃣ 測試外傭回覆（內容應該被屏蔽）...');
        const helperReply = await messagingService.sendMessage(helper.id, employer.id, 'Thank you for your interest! I have 5 years of experience.');
        console.log(`✅ 外傭回覆發送成功: ${helperReply.id}`);
        console.log(`內容已屏蔽: ${helperReply.isContentMasked}`);
        console.log(`屏蔽內容: ${helperReply.maskedContent}\n`);
        // 4. 創建訂閱並測試無限制訊息
        console.log('4️⃣ 創建訂閱並測試無限制訊息...');
        // 創建訂閱方案
        const plan = await Subscription_1.SubscriptionModel.createPlan({
            name: '測試方案',
            duration: 30,
            price: 10000,
            currency: 'HKD',
            features: ['無限訊息', '查看聯繫方式'],
            isActive: true
        });
        // 創建用戶訂閱
        const subscription = await Subscription_1.SubscriptionModel.createUserSubscription({
            userId: employer.id,
            planId: plan.id,
            status: 'active',
            startDate: new Date(),
            endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            autoRenew: false
        });
        console.log(`✅ 訂閱創建成功: ${subscription.id}\n`);
        // 檢查訂閱後的狀態
        status = await messagingService.getConversationStatus(employer.id, helper.id);
        console.log(`訂閱後狀態: 已發送 ${status.messageCount} 訊息`);
        console.log(`有訂閱: ${status.hasSubscription}, 可繼續發送: ${status.canSendMore}`);
        console.log(`剩餘訊息: ${status.remainingMessages === -1 ? '無限制' : status.remainingMessages}\n`);
        // 發送包含數字的訊息（現在應該可以）
        console.log('訂閱後發送包含數字的訊息...');
        try {
            const msg4 = await messagingService.sendMessage(employer.id, helper.id, 'My phone number is 12345678, please call me.');
            console.log(`✅ 訊息發送成功: ${msg4.id}`);
            console.log(`包含數字: ${msg4.containsNumbers}\n`);
        }
        catch (error) {
            console.log(`❌ 訊息發送失敗: ${error.message}\n`);
        }
        // 外傭回覆（內容不應該被屏蔽）
        console.log('訂閱後外傭回覆（內容不應該被屏蔽）...');
        const helperReply2 = await messagingService.sendMessage(helper.id, employer.id, 'Sure! I will call you soon. My experience includes childcare and cooking.');
        console.log(`✅ 外傭回覆發送成功: ${helperReply2.id}`);
        console.log(`內容已屏蔽: ${helperReply2.isContentMasked}`);
        console.log(`完整內容可見\n`);
        // 5. 測試獲取對話（檢查內容屏蔽）
        console.log('5️⃣ 測試獲取對話（檢查內容屏蔽）...');
        const messages = await messagingService.getConversation(employer.id, helper.id);
        console.log(`✅ 獲取到 ${messages.length} 條訊息`);
        messages.forEach((msg, index) => {
            const from = msg.fromUserId === employer.id ? '僱主' : '外傭';
            const masked = msg.isContentMasked ? '（已屏蔽）' : '';
            console.log(`  ${index + 1}. ${from}: ${msg.content.substring(0, 50)}... ${masked}`);
        });
        console.log('\n✅ 所有測試完成！');
        // 清理測試數據
        console.log('\n🧹 清理測試數據...');
        await database_1.db.query('DELETE FROM messages WHERE from_user_id = $1 OR to_user_id = $1', [employer.id]);
        await database_1.db.query('DELETE FROM conversations WHERE employer_id = $1', [employer.id]);
        await database_1.db.query('DELETE FROM user_subscriptions WHERE user_id = $1', [employer.id]);
        await database_1.db.query('DELETE FROM subscription_plans WHERE id = $1', [plan.id]);
        await database_1.db.query('DELETE FROM users WHERE id = $1 OR id = $2', [employer.id, helper.id]);
        console.log('✅ 清理完成');
    }
    catch (error) {
        console.error('❌ 測試失敗:', error);
    }
    finally {
        process.exit(0);
    }
}
testMessageLimits();
//# sourceMappingURL=test-message-limits.js.map