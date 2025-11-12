import { MessagingService as IMessagingService } from '../interfaces/services';
import { Message, User } from '@shared/types';
export interface MessageLimitStatus {
    canSend: boolean;
    messageCount: number;
    hasSubscription: boolean;
    reason: string;
}
export declare class MessagingService implements IMessagingService {
    /**
     * 檢測內容是否包含數字（阿拉伯、中文、英文、羅馬數字）
     */
    private containsNumbers;
    /**
     * 屏蔽訊息內容（供未訂閱僱主查看）
     */
    private maskMessageContent;
    /**
     * 檢查僱主是否可以發送訊息
     */
    checkMessageLimit(employerId: string, helperId: string): Promise<MessageLimitStatus>;
    /**
     * 獲取對話狀態
     */
    getConversationStatus(employerId: string, helperId: string): Promise<{
        messageCount: number;
        hasSubscription: boolean;
        canSendMore: boolean;
        remainingMessages: number;
    }>;
    /**
     * 發送訊息（增強版，包含訂閱限制檢查）
     */
    sendMessage(fromUserId: string, toUserId: string, content: string): Promise<Message>;
    /**
     * 記錄內容審核動作
     */
    private logModerationAction;
    /**
     * 獲取對話訊息
     */
    getConversation(userId1: string, userId2: string, limit?: number, offset?: number): Promise<Message[]>;
    /**
     * 獲取用戶的所有對話列表
     */
    getConversations(userId: string): Promise<Array<{
        otherUser: User;
        lastMessage: Message;
        unreadCount: number;
    }>>;
    /**
     * 標記訊息為已讀
     */
    markAsRead(messageId: string): Promise<void>;
    /**
     * 標記對話中的所有未讀訊息為已讀
     */
    markConversationAsRead(userId: string, otherUserId: string): Promise<void>;
    /**
     * 更新用戶的回覆率
     */
    updateReplyRate(userId: string): Promise<number>;
    /**
     * 獲取用戶的回覆率統計
     */
    getReplyRateStats(userId: string): Promise<{
        replyRate: number;
        totalReceived: number;
        totalReplied: number;
        averageReplyTime: number;
    }>;
    /**
     * 獲取用戶的訊息統計
     */
    getMessageStats(userId: string): Promise<{
        totalSent: number;
        totalReceived: number;
        totalUnread: number;
        conversationCount: number;
    }>;
    /**
     * 檢查用戶是否有權限查看訊息
     */
    canUserAccessMessage(userId: string, messageId: string): Promise<boolean>;
    /**
     * 異步更新回覆率（不阻塞主流程）
     */
    private updateReplyRateAsync;
}
export declare const messagingService: MessagingService;
//# sourceMappingURL=MessagingService.d.ts.map