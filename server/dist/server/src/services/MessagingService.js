"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.messagingService = exports.MessagingService = void 0;
const Message_1 = require("../models/Message");
const User_1 = require("../models/User");
const Subscription_1 = require("../models/Subscription");
const validation_1 = require("../utils/validation");
const ContentModerationService_1 = require("./ContentModerationService");
const database_1 = require("../config/database");
class MessagingService {
    /**
     * 檢測內容是否包含數字（阿拉伯、中文、英文、羅馬數字）
     */
    containsNumbers(content) {
        // 阿拉伯數字 0-9
        const arabicNumbers = /[0-9]/;
        // 中文數字
        const chineseNumbers = /[零一二三四五六七八九十百千萬億兆壹貳參肆伍陸柒捌玖拾佰仟]/;
        // 英文數字（單詞形式）
        const englishNumbers = /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|billion)\b/i;
        // 羅馬數字
        const romanNumbers = /\b(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII|XIII|XIV|XV|XVI|XVII|XVIII|XIX|XX|XXX|XL|L|LX|LXX|LXXX|XC|C|CC|CCC|CD|D|DC|DCC|DCCC|CM|M|MM|MMM)\b/;
        return arabicNumbers.test(content) ||
            chineseNumbers.test(content) ||
            englishNumbers.test(content) ||
            romanNumbers.test(content);
    }
    /**
     * 屏蔽訊息內容（供未訂閱僱主查看）
     */
    maskMessageContent(content) {
        return '🔒 此訊息內容已隱藏。訂閱以查看完整訊息內容。';
    }
    /**
     * 檢查僱主是否可以發送訊息
     */
    async checkMessageLimit(employerId, helperId) {
        try {
            const query = `SELECT * FROM can_employer_send_message($1, $2)`;
            const result = await database_1.db.query(query, [employerId, helperId]);
            if (result.rows.length === 0) {
                return {
                    canSend: false,
                    messageCount: 0,
                    hasSubscription: false,
                    reason: '無法檢查訊息限制'
                };
            }
            const row = result.rows[0];
            return {
                canSend: row.can_send,
                messageCount: row.message_count,
                hasSubscription: row.has_subscription,
                reason: row.reason
            };
        }
        catch (error) {
            console.error('Check message limit error:', error);
            throw error;
        }
    }
    /**
     * 獲取對話狀態
     */
    async getConversationStatus(employerId, helperId) {
        try {
            const limitStatus = await this.checkMessageLimit(employerId, helperId);
            const remainingMessages = limitStatus.hasSubscription
                ? -1 // 無限制
                : Math.max(0, 3 - limitStatus.messageCount);
            return {
                messageCount: limitStatus.messageCount,
                hasSubscription: limitStatus.hasSubscription,
                canSendMore: limitStatus.canSend,
                remainingMessages
            };
        }
        catch (error) {
            console.error('Get conversation status error:', error);
            throw error;
        }
    }
    /**
     * 發送訊息（增強版，包含訂閱限制檢查）
     */
    async sendMessage(fromUserId, toUserId, content) {
        try {
            // 驗證輸入
            if (!fromUserId || !toUserId || !content?.trim()) {
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'message', message: '發送者、接收者和訊息內容不能為空' }
                ]);
            }
            if (fromUserId === toUserId) {
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'message', message: '不能發送訊息給自己' }
                ]);
            }
            // 驗證用戶是否存在
            const [fromUser, toUser] = await Promise.all([
                User_1.UserModel.findById(fromUserId),
                User_1.UserModel.findById(toUserId)
            ]);
            if (!fromUser) {
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'fromUserId', message: '發送者不存在' }
                ]);
            }
            if (!toUser) {
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'toUserId', message: '接收者不存在' }
                ]);
            }
            // 如果發送者是僱主，檢查訊息限制
            if (fromUser.userType === 'employer') {
                const limitStatus = await this.checkMessageLimit(fromUserId, toUserId);
                // 檢查是否超過訊息限制
                if (!limitStatus.canSend) {
                    throw new validation_1.ValidationError('訊息限制', [
                        {
                            field: 'subscription',
                            message: limitStatus.reason,
                            // code: 'MESSAGE_LIMIT_REACHED' // 移除不存在的屬性
                        }
                    ]);
                }
                // 如果沒有訂閱，檢查內容是否包含數字
                if (!limitStatus.hasSubscription && this.containsNumbers(content.trim())) {
                    throw new validation_1.ValidationError('訊息內容限制', [
                        {
                            field: 'content',
                            message: '未訂閱用戶不能發送包含數字的訊息。請訂閱以解除此限制。',
                            // code: 'NUMBERS_NOT_ALLOWED' // 移除不存在的屬性
                        }
                    ]);
                }
            }
            // 內容審核檢查（使用預設語言）
            const moderationResult = await ContentModerationService_1.ContentModerationService.moderateContent(content.trim(), ['zh-TW', 'en'] // 預設檢查繁中和英文
            );
            // 如果內容違規，拒絕發送並記錄
            if (!moderationResult.isAllowed) {
                // 記錄審核日誌
                await this.logModerationAction(fromUserId, 'blocked', moderationResult.violations.join(', '), content.trim(), moderationResult.filteredContent);
                throw new validation_1.ValidationError('訊息內容違規', [
                    {
                        field: 'content',
                        message: `訊息包含不允許的內容：${moderationResult.violations.join('、')}`
                    }
                ]);
            }
            // 檢查是否需要屏蔽內容（外傭回覆未訂閱僱主）
            let isContentMasked = false;
            let maskedContent = null;
            if (fromUser.userType === 'helper' && toUser.userType === 'employer') {
                // 檢查僱主是否有訂閱
                const hasSubscription = await Subscription_1.SubscriptionModel.hasValidSubscription(toUserId);
                if (!hasSubscription) {
                    isContentMasked = true;
                    maskedContent = this.maskMessageContent(moderationResult.filteredContent);
                }
            }
            // 創建訊息（使用過濾後的內容）
            const message = await Message_1.MessageModel.create({
                fromUserId,
                toUserId,
                content: moderationResult.filteredContent,
                messageType: 'text',
                isContentMasked,
                maskedContent,
                containsNumbers: this.containsNumbers(content.trim())
            });
            // 記錄審核日誌（允許通過）
            await this.logModerationAction(fromUserId, 'allowed', null, content.trim(), moderationResult.filteredContent, message.id);
            // 異步更新回覆率（不等待結果）
            this.updateReplyRateAsync(toUserId);
            return message;
        }
        catch (error) {
            console.error('Send message error:', error);
            throw error;
        }
    }
    /**
     * 記錄內容審核動作
     */
    async logModerationAction(userId, action, violationType, detectedContent, filteredContent, messageId) {
        try {
            const query = `
        INSERT INTO moderation_logs 
          (message_id, user_id, action, violation_type, detected_content, filtered_content)
        VALUES ($1, $2, $3, $4, $5, $6)
      `;
            await database_1.db.query(query, [
                messageId || null,
                userId,
                action,
                violationType,
                detectedContent,
                filteredContent
            ]);
        }
        catch (error) {
            // 記錄失敗不應該影響主流程
            console.error('Log moderation action error:', error);
        }
    }
    /**
     * 獲取對話訊息
     */
    async getConversation(userId1, userId2, limit = 50, offset = 0) {
        try {
            // 驗證輸入
            if (!userId1 || !userId2) {
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'userId', message: '用戶 ID 不能為空' }
                ]);
            }
            // 驗證用戶是否存在
            const [user1, user2] = await Promise.all([
                User_1.UserModel.findById(userId1),
                User_1.UserModel.findById(userId2)
            ]);
            if (!user1 || !user2) {
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'userId', message: '用戶不存在' }
                ]);
            }
            // 獲取對話訊息
            const messages = await Message_1.MessageModel.getConversation(userId1, userId2, limit, offset);
            return messages;
        }
        catch (error) {
            console.error('Get conversation error:', error);
            throw error;
        }
    }
    /**
     * 獲取用戶的所有對話列表
     */
    async getConversations(userId) {
        try {
            // 驗證輸入
            if (!userId) {
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'userId', message: '用戶 ID 不能為空' }
                ]);
            }
            // 驗證用戶是否存在
            const user = await User_1.UserModel.findById(userId);
            if (!user) {
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'userId', message: '用戶不存在' }
                ]);
            }
            // 獲取對話列表
            const conversations = await Message_1.MessageModel.getConversations(userId);
            // 獲取其他用戶的詳細資訊
            const result = await Promise.all(conversations.map(async (conv) => {
                const otherUser = await User_1.UserModel.findById(conv.otherUserId);
                if (!otherUser) {
                    return null; // 跳過不存在的用戶
                }
                return {
                    otherUser: User_1.UserModel.serialize(otherUser),
                    lastMessage: conv.lastMessage,
                    unreadCount: conv.unreadCount
                };
            }));
            // 過濾掉 null 值
            return result.filter(item => item !== null);
        }
        catch (error) {
            console.error('Get conversations error:', error);
            throw error;
        }
    }
    /**
     * 標記訊息為已讀
     */
    async markAsRead(messageId) {
        try {
            // 驗證輸入
            if (!messageId) {
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'messageId', message: '訊息 ID 不能為空' }
                ]);
            }
            // 標記為已讀
            const success = await Message_1.MessageModel.markAsRead(messageId);
            if (!success) {
                throw new validation_1.ValidationError('操作失敗', [
                    { field: 'messageId', message: '訊息不存在或已經是已讀狀態' }
                ]);
            }
        }
        catch (error) {
            console.error('Mark as read error:', error);
            throw error;
        }
    }
    /**
     * 標記對話中的所有未讀訊息為已讀
     */
    async markConversationAsRead(userId, otherUserId) {
        try {
            // 驗證輸入
            if (!userId || !otherUserId) {
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'userId', message: '用戶 ID 不能為空' }
                ]);
            }
            // 驗證用戶是否存在
            const [user, otherUser] = await Promise.all([
                User_1.UserModel.findById(userId),
                User_1.UserModel.findById(otherUserId)
            ]);
            if (!user || !otherUser) {
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'userId', message: '用戶不存在' }
                ]);
            }
            // 標記對話為已讀
            await Message_1.MessageModel.markConversationAsRead(userId, otherUserId);
        }
        catch (error) {
            console.error('Mark conversation as read error:', error);
            throw error;
        }
    }
    /**
     * 更新用戶的回覆率
     */
    async updateReplyRate(userId) {
        try {
            // 驗證輸入
            if (!userId) {
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'userId', message: '用戶 ID 不能為空' }
                ]);
            }
            // 驗證用戶是否存在
            const user = await User_1.UserModel.findById(userId);
            if (!user) {
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'userId', message: '用戶不存在' }
                ]);
            }
            // 更新回覆率
            const replyRate = await Message_1.MessageModel.updateUserReplyRate(userId);
            return replyRate;
        }
        catch (error) {
            console.error('Update reply rate error:', error);
            throw error;
        }
    }
    /**
     * 獲取用戶的回覆率統計
     */
    async getReplyRateStats(userId) {
        try {
            // 驗證輸入
            if (!userId) {
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'userId', message: '用戶 ID 不能為空' }
                ]);
            }
            // 驗證用戶是否存在
            const user = await User_1.UserModel.findById(userId);
            if (!user) {
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'userId', message: '用戶不存在' }
                ]);
            }
            // 獲取回覆率統計
            const stats = await Message_1.MessageModel.getReplyRate(userId);
            return stats;
        }
        catch (error) {
            console.error('Get reply rate stats error:', error);
            throw error;
        }
    }
    /**
     * 獲取用戶的訊息統計
     */
    async getMessageStats(userId) {
        try {
            // 驗證輸入
            if (!userId) {
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'userId', message: '用戶 ID 不能為空' }
                ]);
            }
            // 驗證用戶是否存在
            const user = await User_1.UserModel.findById(userId);
            if (!user) {
                throw new validation_1.ValidationError('驗證失敗', [
                    { field: 'userId', message: '用戶不存在' }
                ]);
            }
            // 獲取訊息統計
            const stats = await Message_1.MessageModel.getMessageStats(userId);
            return stats;
        }
        catch (error) {
            console.error('Get message stats error:', error);
            throw error;
        }
    }
    /**
     * 檢查用戶是否有權限查看訊息
     */
    async canUserAccessMessage(userId, messageId) {
        try {
            if (!userId || !messageId) {
                return false;
            }
            return await Message_1.MessageModel.canUserAccessMessage(userId, messageId);
        }
        catch (error) {
            console.error('Check message access error:', error);
            return false;
        }
    }
    /**
     * 異步更新回覆率（不阻塞主流程）
     */
    updateReplyRateAsync(userId) {
        // 使用 setTimeout 確保不阻塞主流程
        setTimeout(async () => {
            try {
                await this.updateReplyRate(userId);
            }
            catch (error) {
                console.error('Async update reply rate error:', error);
            }
        }, 0);
    }
}
exports.MessagingService = MessagingService;
// 創建服務實例
exports.messagingService = new MessagingService();
//# sourceMappingURL=MessagingService.js.map