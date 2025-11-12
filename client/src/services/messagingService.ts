import { Message, User, ApiResponse } from '../types';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export interface ConversationItem {
  otherUser: User;
  lastMessage: Message;
  unreadCount: number;
}

export interface MessageStats {
  totalSent: number;
  totalReceived: number;
  totalUnread: number;
  conversationCount: number;
}

export interface ReplyRateStats {
  replyRate: number;
  totalReceived: number;
  totalReplied: number;
  averageReplyTime: number;
}

class MessagingService {
  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('authToken');
    return {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` })
    };
  }

  /**
   * 發送訊息
   */
  async sendMessage(toUserId: string, content: string): Promise<Message> {
    const response = await fetch(`${API_BASE_URL}/messages`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ toUserId, content })
    });

    const result: ApiResponse<Message> = await response.json();

    if (!result.success) {
      throw new Error(result.error || '發送訊息失敗');
    }

    return result.data!;
  }

  /**
   * 獲取對話訊息
   */
  async getConversation(
    userId: string, 
    limit: number = 50, 
    offset: number = 0
  ): Promise<Message[]> {
    const params = new URLSearchParams({
      limit: limit.toString(),
      offset: offset.toString()
    });

    const response = await fetch(
      `${API_BASE_URL}/messages/conversation/${userId}?${params}`,
      {
        method: 'GET',
        headers: this.getAuthHeaders()
      }
    );

    const result: ApiResponse<Message[]> = await response.json();

    if (!result.success) {
      throw new Error(result.error || '獲取對話失敗');
    }

    return result.data || [];
  }

  /**
   * 獲取所有對話列表
   */
  async getConversations(): Promise<ConversationItem[]> {
    const response = await fetch(`${API_BASE_URL}/messages/conversations`, {
      method: 'GET',
      headers: this.getAuthHeaders()
    });

    const result: ApiResponse<ConversationItem[]> = await response.json();

    if (!result.success) {
      throw new Error(result.error || '獲取對話列表失敗');
    }

    return result.data || [];
  }

  /**
   * 標記訊息為已讀
   */
  async markAsRead(messageId: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/messages/${messageId}/read`, {
      method: 'PUT',
      headers: this.getAuthHeaders()
    });

    const result: ApiResponse = await response.json();

    if (!result.success) {
      throw new Error(result.error || '標記已讀失敗');
    }
  }

  /**
   * 標記對話為已讀
   */
  async markConversationAsRead(userId: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/messages/conversation/${userId}/read`, {
      method: 'PUT',
      headers: this.getAuthHeaders()
    });

    const result: ApiResponse = await response.json();

    if (!result.success) {
      throw new Error(result.error || '標記對話已讀失敗');
    }
  }

  /**
   * 獲取回覆率統計
   */
  async getReplyRateStats(): Promise<ReplyRateStats> {
    const response = await fetch(`${API_BASE_URL}/messages/stats/reply-rate`, {
      method: 'GET',
      headers: this.getAuthHeaders()
    });

    const result: ApiResponse<ReplyRateStats> = await response.json();

    if (!result.success) {
      throw new Error(result.error || '獲取回覆率統計失敗');
    }

    return result.data!;
  }

  /**
   * 獲取訊息統計
   */
  async getMessageStats(): Promise<MessageStats> {
    const response = await fetch(`${API_BASE_URL}/messages/stats`, {
      method: 'GET',
      headers: this.getAuthHeaders()
    });

    const result: ApiResponse<MessageStats> = await response.json();

    if (!result.success) {
      throw new Error(result.error || '獲取訊息統計失敗');
    }

    return result.data!;
  }

  /**
   * 更新回覆率
   */
  async updateReplyRate(): Promise<number> {
    const response = await fetch(`${API_BASE_URL}/messages/reply-rate`, {
      method: 'PUT',
      headers: this.getAuthHeaders()
    });

    const result: ApiResponse<{ replyRate: number }> = await response.json();

    if (!result.success) {
      throw new Error(result.error || '更新回覆率失敗');
    }

    return result.data!.replyRate;
  }

  /**
   * 檢查訊息限制狀態
   */
  async checkMessageLimit(helperId: string): Promise<{
    canSend: boolean;
    messageCount: number;
    hasSubscription: boolean;
    reason: string;
  }> {
    const response = await fetch(`${API_BASE_URL}/messages/limit-status/${helperId}`, {
      method: 'GET',
      headers: this.getAuthHeaders()
    });

    const result: ApiResponse = await response.json();

    if (!result.success) {
      throw new Error(result.error || '檢查訊息限制失敗');
    }

    return result.data!;
  }

  /**
   * 獲取對話狀態
   */
  async getConversationStatus(helperId: string): Promise<{
    messageCount: number;
    hasSubscription: boolean;
    canSendMore: boolean;
    remainingMessages: number;
  }> {
    const response = await fetch(`${API_BASE_URL}/messages/conversation-status/${helperId}`, {
      method: 'GET',
      headers: this.getAuthHeaders()
    });

    const result: ApiResponse = await response.json();

    if (!result.success) {
      throw new Error(result.error || '獲取對話狀態失敗');
    }

    return result.data!;
  }
}

export const messagingService = new MessagingService();