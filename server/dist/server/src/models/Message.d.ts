import { Message } from '@shared/types';
export declare class MessageModel {
    static create(messageData: {
        fromUserId: string;
        toUserId: string;
        content: string;
        messageType?: 'text' | 'image' | 'document';
        isContentMasked?: boolean;
        maskedContent?: string | null;
        containsNumbers?: boolean;
    }): Promise<Message>;
    static getConversation(userId1: string, userId2: string, limit?: number, offset?: number): Promise<Message[]>;
    static getConversations(userId: string): Promise<Array<{
        otherUserId: string;
        lastMessage: Message;
        unreadCount: number;
    }>>;
    static markAsRead(messageId: string): Promise<boolean>;
    static markConversationAsRead(userId: string, otherUserId: string): Promise<number>;
    static getReplyRate(userId: string): Promise<{
        replyRate: number;
        totalReceived: number;
        totalReplied: number;
        averageReplyTime: number;
    }>;
    static updateUserReplyRate(userId: string): Promise<number>;
    static getMessageStats(userId: string): Promise<{
        totalSent: number;
        totalReceived: number;
        totalUnread: number;
        conversationCount: number;
    }>;
    static findById(id: string): Promise<Message | null>;
    static delete(id: string): Promise<boolean>;
    static canUserAccessMessage(userId: string, messageId: string): Promise<boolean>;
    private static mapRowToMessage;
}
//# sourceMappingURL=Message.d.ts.map