import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { messagingService, ConversationItem, MessageStats, ReplyRateStats } from '../services/messagingService';
import { HelperProfile, VerificationStatus } from '../types';

interface ProfileCompleteness {
  personalInfo: boolean;
  workExperience: boolean;
  photos: boolean;
  documents: boolean;
  completionPercentage: number;
}

const HelperDashboard: React.FC = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<HelperProfile | null>(null);
  const [profileCompleteness, setProfileCompleteness] = useState<ProfileCompleteness>({
    personalInfo: false,
    workExperience: false,
    photos: false,
    documents: false,
    completionPercentage: 0
  });
  const [recentConversations, setRecentConversations] = useState<ConversationItem[]>([]);
  const [messageStats, setMessageStats] = useState<MessageStats | null>(null);
  const [replyRateStats, setReplyRateStats] = useState<ReplyRateStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      // 載入個人檔案
      await loadProfile();

      // 載入最近對話
      try {
        const conversations = await messagingService.getConversations();
        setRecentConversations(conversations.slice(0, 5));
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

      // 載入回覆率統計
      try {
        const replyStats = await messagingService.getReplyRateStats();
        setReplyRateStats(replyStats);
      } catch (error) {
        console.error('載入回覆率統計失敗:', error);
      }
    } catch (error) {
      console.error('載入儀表板資料失敗:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadProfile = async () => {
    try {
      // TODO: 實際從 API 載入個人檔案
      // 這裡使用模擬資料
      const mockProfile: HelperProfile = {
        userId: user?.id || '',
        personalInfo: {
          name: '張小美',
          age: 28,
          nationality: 'Philippines',
          languages: ['Chinese', 'English', 'Tagalog']
        },
        workExperience: {
          yearsOfExperience: 3,
          skills: ['cooking', 'childcare', 'cleaning'],
          previousJobs: []
        },
        photos: [],
        documents: [],
        replyRate: 85,
        verificationStatus: {
          identity: true,
          workExperience: false,
          references: false,
          backgroundCheck: false
        }
      };

      setProfile(mockProfile);
      calculateProfileCompleteness(mockProfile);
    } catch (error) {
      console.error('載入個人檔案失敗:', error);
    }
  };

  const calculateProfileCompleteness = (profile: HelperProfile) => {
    const completeness: ProfileCompleteness = {
      personalInfo: !!(profile.personalInfo.name && profile.personalInfo.age && profile.personalInfo.nationality),
      workExperience: !!(profile.workExperience.yearsOfExperience && profile.workExperience.skills.length > 0),
      photos: profile.photos.length > 0,
      documents: profile.documents.length > 0,
      completionPercentage: 0
    };

    const completedSections = Object.values(completeness).filter(Boolean).length - 1; // 減去 completionPercentage
    completeness.completionPercentage = Math.round((completedSections / 4) * 100);

    setProfileCompleteness(completeness);
  };

  const getVerificationStatusText = (status: boolean) => {
    return status ? '已驗證' : '未驗證';
  };

  const getVerificationStatusColor = (status: boolean) => {
    return status ? 'text-green-600 bg-green-100' : 'text-gray-600 bg-gray-100';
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
          歡迎回來，{profile?.personalInfo.name || user?.phoneNumber || '外傭'}
        </h1>
        <p className="mt-2 text-sm sm:text-base text-gray-600 font-zh">
          管理您的個人檔案和回覆僱主訊息
        </p>
      </div>

      {/* 統計卡片 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 mb-6 sm:mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-8 w-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate font-zh">
                  檔案完整度
                </dt>
                <dd className="text-lg font-medium text-gray-900">
                  {profileCompleteness.completionPercentage}%
                </dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-8 w-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate font-zh">
                  回覆率
                </dt>
                <dd className="text-lg font-medium text-gray-900">
                  {replyRateStats?.replyRate || profile?.replyRate || 0}%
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

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg className="h-8 w-8 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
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
      </div>

      <div className="grid-responsive-2">
        {/* 檔案完整度和認證狀態 */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4 font-zh">
            檔案狀態
          </h2>
          
          {/* 完整度進度條 */}
          <div className="mb-6">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-gray-700 font-zh">
                檔案完整度
              </span>
              <span className="text-sm text-gray-500">
                {profileCompleteness.completionPercentage}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-primary-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${profileCompleteness.completionPercentage}%` }}
              ></div>
            </div>
          </div>

          {/* 檔案項目檢查清單 */}
          <div className="space-y-3 mb-6">
            <div className="flex items-center">
              <div className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center ${
                profileCompleteness.personalInfo ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'
              }`}>
                {profileCompleteness.personalInfo ? (
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
                  </svg>
                )}
              </div>
              <span className="ml-3 text-sm text-gray-700 font-zh">個人基本資訊</span>
              {!profileCompleteness.personalInfo && (
                <Link to="/profile" className="ml-auto text-xs text-primary-600 hover:text-primary-700">
                  完成
                </Link>
              )}
            </div>

            <div className="flex items-center">
              <div className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center ${
                profileCompleteness.workExperience ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'
              }`}>
                {profileCompleteness.workExperience ? (
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
                  </svg>
                )}
              </div>
              <span className="ml-3 text-sm text-gray-700 font-zh">工作經驗</span>
              {!profileCompleteness.workExperience && (
                <Link to="/profile" className="ml-auto text-xs text-primary-600 hover:text-primary-700">
                  完成
                </Link>
              )}
            </div>

            <div className="flex items-center">
              <div className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center ${
                profileCompleteness.photos ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'
              }`}>
                {profileCompleteness.photos ? (
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
                  </svg>
                )}
              </div>
              <span className="ml-3 text-sm text-gray-700 font-zh">個人照片</span>
              {!profileCompleteness.photos && (
                <Link to="/profile" className="ml-auto text-xs text-primary-600 hover:text-primary-700">
                  上傳
                </Link>
              )}
            </div>

            <div className="flex items-center">
              <div className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center ${
                profileCompleteness.documents ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'
              }`}>
                {profileCompleteness.documents ? (
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
                  </svg>
                )}
              </div>
              <span className="ml-3 text-sm text-gray-700 font-zh">身份證件</span>
              {!profileCompleteness.documents && (
                <Link to="/profile" className="ml-auto text-xs text-primary-600 hover:text-primary-700">
                  上傳
                </Link>
              )}
            </div>
          </div>

          {/* 認證狀態 */}
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-3 font-zh">
              認證狀態
            </h3>
            <div className="space-y-2">
              {profile?.verificationStatus && Object.entries(profile.verificationStatus).map(([key, status]) => (
                <div key={key} className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 font-zh">
                    {key === 'identity' ? '身份驗證' : 
                     key === 'workExperience' ? '工作經驗' : 
                     key === 'references' ? '推薦信' : '背景調查'}
                  </span>
                  <span className={`px-2 py-1 text-xs rounded-full ${getVerificationStatusColor(status)} font-zh`}>
                    {getVerificationStatusText(status)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 訊息通知和回覆提醒 */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900 font-zh">
              訊息中心
            </h2>
            <Link
              to="/messages"
              className="text-primary-600 hover:text-primary-700 text-sm font-medium"
            >
              查看所有訊息
            </Link>
          </div>

          {/* 回覆率提醒 */}
          {replyRateStats && replyRateStats.replyRate < 70 && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-yellow-800 font-zh">
                    回覆率偏低
                  </h3>
                  <div className="mt-2 text-sm text-yellow-700 font-zh">
                    <p>您的回覆率為 {replyRateStats.replyRate}%，建議及時回覆僱主訊息以提高曝光率。</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 最近對話 */}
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
                        {conversation.otherUser.phoneNumber?.slice(-2) || 'E'}
                      </span>
                    </div>
                  </div>
                  <div className="ml-4 flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {conversation.otherUser.phoneNumber || '僱主'}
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
              暫無訊息記錄
            </div>
          )}

          {/* 快速操作 */}
          <div className="mt-6 pt-4 border-t border-gray-200">
            <div className="flex space-x-3">
              <Link
                to="/profile"
                className="flex-1 bg-primary-600 text-white text-center py-2 px-4 rounded-md text-sm font-medium hover:bg-primary-700 transition-colors font-zh"
              >
                完善檔案
              </Link>
              <Link
                to="/messages"
                className="flex-1 bg-gray-100 text-gray-700 text-center py-2 px-4 rounded-md text-sm font-medium hover:bg-gray-200 transition-colors font-zh"
              >
                回覆訊息
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HelperDashboard;