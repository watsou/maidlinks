import React, { useState, useEffect, useRef } from 'react';
import { Message, User, ConversationStatus } from '../types';
import { messagingService } from '../services/messagingService';
import { useAuth } from '../contexts/AuthContext';
import MessageLimitPrompt from './MessageLimitPrompt';

interface ChatRoomProps {
  otherUser: User;
  onClose: () => void;
}

export const ChatRoom: React.FC<ChatRoomProps> = ({ otherUser, onClose }) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conversationStatus, setConversationStatus] = useState<ConversationStatus | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // 載入對話訊息和狀態
  useEffect(() => {
    loadMessages();
    if (user?.userType === 'employer') {
      loadConversationStatus();
    }
  }, [otherUser.id]);

  // 自動滾動到最新訊息
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // 標記對話為已讀
  useEffect(() => {
    if (messages.length > 0) {
      markConversationAsRead();
    }
  }, [messages, otherUser.id]);

  const loadMessages = async () => {
    try {
      setLoading(true);
      setError(null);
      const conversationMessages = await messagingService.getConversation(otherUser.id);
      // 訊息按時間順序排列（最舊的在前）
      setMessages(conversationMessages.reverse());
    } catch (err) {
      setError(err instanceof Error ? err.message : '載入訊息失敗');
    } finally {
      setLoading(false);
    }
  };

  const loadConversationStatus = async () => {
    try {
      const status = await messagingService.getConversationStatus(otherUser.id);
      setConversationStatus(status);
    } catch (err) {
      console.error('載入對話狀態失敗:', err);
    }
  };

  const markConversationAsRead = async () => {
    try {
      await messagingService.markConversationAsRead(otherUser.id);
    } catch (err) {
      console.error('標記已讀失敗:', err);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newMessage.trim() || sending) return;

    try {
      setSending(true);
      setError(null);
      
      const message = await messagingService.sendMessage(otherUser.id, newMessage.trim());
      setMessages(prev => [...prev, message]);
      setNewMessage('');
      
      // 更新對話狀態（如果是僱主）
      if (user?.userType === 'employer') {
        await loadConversationStatus();
      }
      
      // 重新聚焦輸入框
      inputRef.current?.focus();
    } catch (err: any) {
      // 處理特定錯誤
      if (err.response?.data?.code === 'MESSAGE_LIMIT_REACHED') {
        setError('已達到免費訊息限制。請訂閱以繼續發送訊息。');
      } else if (err.response?.data?.code === 'NUMBERS_NOT_ALLOWED') {
        setError('未訂閱用戶不能發送包含數字的訊息。請訂閱以解除此限制。');
      } else {
        setError(err instanceof Error ? err.message : '發送訊息失敗');
      }
    } finally {
      setSending(false);
    }
  };

  const formatMessageTime = (date: Date) => {
    const now = new Date();
    const messageDate = new Date(date);
    const diffInHours = (now.getTime() - messageDate.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return messageDate.toLocaleTimeString('zh-TW', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    } else if (diffInHours < 24 * 7) {
      return messageDate.toLocaleDateString('zh-TW', { 
        weekday: 'short',
        hour: '2-digit', 
        minute: '2-digit' 
      });
    } else {
      return messageDate.toLocaleDateString('zh-TW', { 
        month: 'short',
        day: 'numeric',
        hour: '2-digit', 
        minute: '2-digit' 
      });
    }
  };

  const isMyMessage = (message: Message) => {
    return message.fromUserId === user?.id;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-gray-600">載入對話中...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white rounded-lg shadow-lg">
      {/* 聊天室標題 */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <div className="flex items-center">
          <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-semibold">
            {otherUser.phoneNumber?.slice(-2) || 'U'}
          </div>
          <div className="ml-3">
            <h3 className="font-semibold text-gray-900">
              {otherUser.phoneNumber || '用戶'}
            </h3>
            <p className="text-sm text-gray-500">
              {otherUser.userType === 'helper' ? '外傭' : '僱主'}
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* 訊息限制提示（僅僱主） */}
      {user?.userType === 'employer' && conversationStatus && (
        <div className="p-4">
          <MessageLimitPrompt
            messageCount={conversationStatus.messageCount}
            remainingMessages={conversationStatus.remainingMessages}
            onClose={() => setError(null)}
          />
        </div>
      )}

      {/* 錯誤訊息 */}
      {error && (
        <div className="p-4 bg-red-50 border-l-4 border-red-400">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* 訊息列表 */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <p className="mt-2">還沒有訊息，開始對話吧！</p>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${isMyMessage(message) ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                  isMyMessage(message)
                    ? 'bg-blue-500 text-white'
                    : message.isContentMasked
                    ? 'bg-gray-100 border-2 border-gray-300 text-gray-600'
                    : 'bg-gray-200 text-gray-900'
                }`}
              >
                <p className="text-sm">{message.content}</p>
                {message.isContentMasked && !isMyMessage(message) && (
                  <div className="mt-2 flex items-center text-xs text-gray-500">
                    <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                    </svg>
                    <span>訂閱以查看完整內容</span>
                  </div>
                )}
                <div className={`flex items-center mt-1 ${
                  isMyMessage(message) ? 'justify-end' : 'justify-start'
                }`}>
                  <span className={`text-xs ${
                    isMyMessage(message) ? 'text-blue-100' : 'text-gray-500'
                  }`}>
                    {formatMessageTime(message.sentAt)}
                  </span>
                  {isMyMessage(message) && (
                    <span className="ml-2 text-xs text-blue-100">
                      {message.readAt ? '已讀' : '已發送'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* 訊息輸入框 */}
      <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-200">
        <div className="flex space-x-2">
          <input
            ref={inputRef}
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="輸入訊息..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={sending}
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || sending}
            className="px-6 py-2 bg-blue-500 text-white rounded-full hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {sending ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};