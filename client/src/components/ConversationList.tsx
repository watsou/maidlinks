import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { messagingService, ConversationItem } from '../services/messagingService';

interface ConversationListProps {
  onSelectConversation: (user: User) => void;
  selectedUserId?: string;
}

export const ConversationList: React.FC<ConversationListProps> = ({ 
  onSelectConversation, 
  selectedUserId 
}) => {
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadConversations();
  }, []);

  const loadConversations = async () => {
    try {
      setLoading(true);
      setError(null);
      const conversationList = await messagingService.getConversations();
      setConversations(conversationList);
    } catch (err) {
      setError(err instanceof Error ? err.message : '載入對話列表失敗');
    } finally {
      setLoading(false);
    }
  };

  const formatLastMessageTime = (date: Date) => {
    const now = new Date();
    const messageDate = new Date(date);
    const diffInHours = (now.getTime() - messageDate.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 1) {
      const diffInMinutes = Math.floor((now.getTime() - messageDate.getTime()) / (1000 * 60));
      return diffInMinutes < 1 ? '剛剛' : `${diffInMinutes}分鐘前`;
    } else if (diffInHours < 24) {
      return `${Math.floor(diffInHours)}小時前`;
    } else if (diffInHours < 24 * 7) {
      return messageDate.toLocaleDateString('zh-TW', { weekday: 'short' });
    } else {
      return messageDate.toLocaleDateString('zh-TW', { 
        month: 'short',
        day: 'numeric'
      });
    }
  };

  const truncateMessage = (content: string, maxLength: number = 50) => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + '...';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-gray-600">載入對話中...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 border-l-4 border-red-400">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <p className="text-sm text-red-700">{error}</p>
            <button
              onClick={loadConversations}
              className="mt-2 text-sm text-red-600 hover:text-red-800 underline"
            >
              重新載入
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="text-center text-gray-500 py-8">
        <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
        <p className="mt-2">還沒有對話</p>
        <p className="text-sm text-gray-400 mt-1">開始與其他用戶聊天吧！</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">對話</h2>
          <button
            onClick={loadConversations}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
            title="重新整理"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>
      </div>

      <div className="divide-y divide-gray-200">
        {conversations.map((conversation) => (
          <div
            key={conversation.otherUser.id}
            onClick={() => onSelectConversation(conversation.otherUser)}
            className={`p-4 hover:bg-gray-50 cursor-pointer transition-colors ${
              selectedUserId === conversation.otherUser.id ? 'bg-blue-50 border-r-4 border-blue-500' : ''
            }`}
          >
            <div className="flex items-center space-x-3">
              {/* 用戶頭像 */}
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center text-white font-semibold">
                  {conversation.otherUser.phoneNumber?.slice(-2) || 'U'}
                </div>
              </div>

              {/* 對話內容 */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {conversation.otherUser.phoneNumber || '用戶'}
                    </p>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      conversation.otherUser.userType === 'helper' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {conversation.otherUser.userType === 'helper' ? '外傭' : '僱主'}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    {conversation.unreadCount > 0 && (
                      <span className="inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white bg-red-500 rounded-full">
                        {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                      </span>
                    )}
                    <p className="text-xs text-gray-500">
                      {formatLastMessageTime(conversation.lastMessage.sentAt)}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-gray-600 truncate mt-1">
                  {truncateMessage(conversation.lastMessage.content)}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};