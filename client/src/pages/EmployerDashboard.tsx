import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { searchHelpers, getFeaturedHelpers } from '../services/searchService';
import { messagingService, ConversationItem, MessageStats } from '../services/messagingService';
import { SearchResult, SearchCriteria } from '../types';
import HelperCard from '../components/HelperCard';

interface QuickFilter {
  id: string;
  label: string;
  criteria: Partial<SearchCriteria>;
}

const EmployerDashboard: React.FC = () => {
  const { user } = useAuth();
  const [featuredHelpers, setFeaturedHelpers] = useState<SearchResult[]>([]);
  const [recentConversations, setRecentConversations] = useState<ConversationItem[]>([]);
  const [messageStats, setMessageStats] = useState<MessageStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // 快速篩選選項
  const quickFilters: QuickFilter[] = [
    {
      id: 'experienced',
      label: '經驗豐富',
      criteria: { experienceLevel: 'experienced' }
    },
    {
      id: 'english',
      label: '英語流利',
      criteria: { languages: ['English'] }
    },
    {
      id: 'cooking',
      label: '擅長烹飪',
      criteria: { skills: ['cooking'] }
    },
    {
      id: 'childcare',
      label: '照顧兒童',
      criteria: { skills: ['childcare'] }
    },
    {
      id: 'eldercare',
      label: '照顧長者',
      criteria: { skills: ['eldercare'] }
    },
    {
      id: 'high-reply',
      label: '高回覆率',
      criteria: { minReplyRate: 80 }
    }
  ];

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      // 載入推薦外傭
      const featuredResponse = await getFeaturedHelpers(6);
      if (featuredResponse.success && featuredResponse.data) {
        setFeaturedHelpers(featuredResponse.data);
      }

      // 載入最近對話
      try {
        const conversations = await messagingService.getConversations();
        setRecentConversations(conversations.slice(0, 5)); // 只顯示最近5個對話
      } catch (error) {
        console.error('載入對話失敗:', error);
      }

      // 載入訊息統計
      try {
        const stats = await messagingService.getMessageStats();
        setMessageStats(stats);
      } catch (error) {
        console.error('載入訊息統計失敗:', error);
      }
    } catch (error) {
      console.error('載入儀表板資料失敗:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickFilter = (filter: QuickFilter) => {
    // 導向搜尋頁面並應用篩選條件
    const params = new URLSearchParams();
    Object.entries(filter.criteria).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        value.forEach(v => params.append(key, v));
      } else if (value !== undefined) {
        params.append(key, value.toString());
      }
    });
    window.location.href = `/search?${params.toString()}`;
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/search?name=${encodeURIComponent(searchQuery.trim())}`;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="container-responsive py-4 sm:py-6 lg:py-8">
      {/* 歡迎區域 */}
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 font-zh">
          歡迎回來，{user?.phoneNumber || '僱主'}
        </h1>
        <p className="mt-2 text-sm sm:text-base text-gray-600 font-zh">
          在這裡管理您的外傭搜尋和聯繫記錄
        </p>
      </div>

      {/* 統計卡片 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-8 w-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate font-zh">
                  對話數量
                </dt>
                <dd className="text-lg font-medium text-gray-900">
                  {messageStats?.conversationCount || 0}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-8 w-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate font-zh">
                  已發送訊息
                </dt>
                <dd className="text-lg font-medium text-gray-900">
                  {messageStats?.totalSent || 0}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-8 w-8 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate font-zh">
                  未讀訊息
                </dt>
                <dd className="text-lg font-medium text-gray-900">
                  {messageStats?.totalUnread || 0}
                </dd>
              </dl>
            </div>
          </div>
        </div>
      </div>

      {/* 搜尋區域 */}
      <div className="bg-white rounded-lg shadow spacing-responsive mb-6 sm:mb-8">
        <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-4 font-zh">
          搜尋外傭
        </h2>
        
        <form onSubmit={handleSearch} className="mb-4 sm:mb-6">
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <div className="flex-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="輸入姓名或關鍵字搜尋..."
                className="w-full px-3 sm:px-4 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500 text-sm sm:text-base touch-target"
              />
            </div>
            <div className="flex gap-3 sm:gap-4">
              <button
                type="submit"
                className="flex-1 sm:flex-none px-4 sm:px-6 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 transition-colors text-sm sm:text-base touch-target"
              >
                搜尋
              </button>
              <Link
                to="/search"
                className="flex-1 sm:flex-none px-4 sm:px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors text-center text-sm sm:text-base touch-target"
              >
                進階搜尋
              </Link>
            </div>
          </div>
        </form>

        {/* 快速篩選 */}
        <div>
          <h3 className="text-sm font-medium text-gray-700 mb-3 font-zh">
            快速篩選
          </h3>
          <div className="flex flex-wrap gap-2">
            {quickFilters.map((filter) => (
              <button
                key={filter.id}
                onClick={() => handleQuickFilter(filter)}
                className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 transition-colors font-zh"
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid-responsive-2">
        {/* 推薦外傭 */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900 font-zh">
              推薦外傭
            </h2>
            <Link
              to="/search"
              className="text-primary-600 hover:text-primary-700 text-sm font-medium"
            >
              查看更多
            </Link>
          </div>
          
          {featuredHelpers.length > 0 ? (
            <div className="space-y-4">
              {featuredHelpers.map((result) => (
                <HelperCard key={result.helper.userId} helper={result.helper} compact />
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500 font-zh">
              暫無推薦外傭
            </div>
          )}
        </div>

        {/* 最近聯繫 */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900 font-zh">
              最近聯繫
            </h2>
            <Link
              to="/messages"
              className="text-primary-600 hover:text-primary-700 text-sm font-medium"
            >
              查看所有訊息
            </Link>
          </div>
          
          {recentConversations.length > 0 ? (
            <div className="space-y-4">
              {recentConversations.map((conversation) => (
                <div
                  key={conversation.otherUser.id}
                  className="flex items-center p-3 rounded-lg hover:bg-gray-50 cursor-pointer"
                  onClick={() => window.location.href = `/messages?userId=${conversation.otherUser.id}`}
                >
                  <div className="flex-shrink-0">
                    <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                      <span className="text-sm font-medium text-gray-700">
                        {conversation.otherUser.phoneNumber?.slice(-2) || 'U'}
                      </span>
                    </div>
                  </div>
                  <div className="ml-4 flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {conversation.otherUser.phoneNumber || '外傭用戶'}
                    </p>
                    <p className="text-sm text-gray-500 truncate">
                      {conversation.lastMessage.content}
                    </p>
                  </div>
                  {conversation.unreadCount > 0 && (
                    <div className="flex-shrink-0">
                      <span className="inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white bg-red-600 rounded-full">
                        {conversation.unreadCount}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500 font-zh">
              暫無聯繫記錄
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmployerDashboard;