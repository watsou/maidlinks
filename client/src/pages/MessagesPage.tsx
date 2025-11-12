import React, { useState } from 'react';
import { User } from '../types';
import { ConversationList } from '../components/ConversationList';
import { ChatRoom } from '../components/ChatRoom';
import { useAuth } from '../contexts/AuthContext';

export const MessagesPage: React.FC = () => {
  const { user } = useAuth();
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isMobileView, setIsMobileView] = useState(false);

  // 檢查是否為手機版面
  React.useEffect(() => {
    const checkMobileView = () => {
      setIsMobileView(window.innerWidth < 768);
    };

    checkMobileView();
    window.addEventListener('resize', checkMobileView);
    return () => window.removeEventListener('resize', checkMobileView);
  }, []);

  const handleSelectConversation = (otherUser: User) => {
    setSelectedUser(otherUser);
  };

  const handleCloseChatRoom = () => {
    setSelectedUser(null);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">請先登入</h2>
          <p className="text-gray-600">您需要登入才能使用訊息功能</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 頁面標題 */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">訊息</h1>
          <p className="mt-2 text-gray-600">與其他用戶進行即時對話</p>
        </div>

        {/* 桌面版佈局 */}
        {!isMobileView && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-200px)]">
            {/* 對話列表 */}
            <div className="lg:col-span-1">
              <ConversationList
                onSelectConversation={handleSelectConversation}
                selectedUserId={selectedUser?.id}
              />
            </div>

            {/* 聊天室 */}
            <div className="lg:col-span-2">
              {selectedUser ? (
                <ChatRoom
                  otherUser={selectedUser}
                  onClose={handleCloseChatRoom}
                />
              ) : (
                <div className="bg-white rounded-lg shadow-lg h-full flex items-center justify-center">
                  <div className="text-center text-gray-500">
                    <svg className="mx-auto h-16 w-16 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                    <h3 className="mt-4 text-lg font-medium text-gray-900">選擇對話</h3>
                    <p className="mt-2 text-gray-600">從左側選擇一個對話開始聊天</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 手機版佈局 */}
        {isMobileView && (
          <div className="h-[calc(100vh-150px)]">
            {selectedUser ? (
              <ChatRoom
                otherUser={selectedUser}
                onClose={handleCloseChatRoom}
              />
            ) : (
              <ConversationList
                onSelectConversation={handleSelectConversation}
                selectedUserId={selectedUser?.id}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
};