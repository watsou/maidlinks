import React, { useState, useEffect } from 'react';
import { messagingService, ReplyRateStats as ReplyRateStatsType, MessageStats } from '../services/messagingService';

interface ReplyRateStatsProps {
  userId?: string;
  showDetailedStats?: boolean;
  className?: string;
}

export const ReplyRateStats: React.FC<ReplyRateStatsProps> = ({ 
  showDetailedStats = false,
  className = ''
}) => {
  const [replyStats, setReplyStats] = useState<ReplyRateStatsType | null>(null);
  const [messageStats, setMessageStats] = useState<MessageStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [replyRateData, messageStatsData] = await Promise.all([
        messagingService.getReplyRateStats(),
        showDetailedStats ? messagingService.getMessageStats() : Promise.resolve(null)
      ]);
      
      setReplyStats(replyRateData);
      setMessageStats(messageStatsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : '載入統計失敗');
    } finally {
      setLoading(false);
    }
  };

  const formatReplyTime = (minutes: number): string => {
    if (minutes < 60) {
      return `${Math.round(minutes)}分鐘`;
    } else if (minutes < 1440) { // 24 hours
      const hours = Math.round(minutes / 60);
      return `${hours}小時`;
    } else {
      const days = Math.round(minutes / 1440);
      return `${days}天`;
    }
  };

  const getReplyRateColor = (rate: number): string => {
    if (rate >= 80) return 'text-green-600';
    if (rate >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getReplyRateBgColor = (rate: number): string => {
    if (rate >= 80) return 'bg-green-100';
    if (rate >= 60) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  if (loading) {
    return (
      <div className={`animate-pulse ${className}`}>
        <div className="bg-gray-200 rounded-lg p-4">
          <div className="h-4 bg-gray-300 rounded w-1/2 mb-2"></div>
          <div className="h-8 bg-gray-300 rounded w-1/4"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`bg-red-50 border border-red-200 rounded-lg p-4 ${className}`}>
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <p className="text-sm text-red-700">{error}</p>
            <button
              onClick={loadStats}
              className="mt-2 text-sm text-red-600 hover:text-red-800 underline"
            >
              重新載入
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!replyStats) {
    return null;
  }

  return (
    <div className={`bg-white rounded-lg shadow ${className}`}>
      <div className="p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">回覆率統計</h3>
        
        {/* 主要回覆率顯示 */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">整體回覆率</span>
            <span className={`text-2xl font-bold ${getReplyRateColor(replyStats.replyRate)}`}>
              {replyStats.replyRate.toFixed(1)}%
            </span>
          </div>
          
          {/* 回覆率進度條 */}
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all duration-300 ${
                replyStats.replyRate >= 80 ? 'bg-green-500' :
                replyStats.replyRate >= 60 ? 'bg-yellow-500' : 'bg-red-500'
              }`}
              style={{ width: `${Math.min(replyStats.replyRate, 100)}%` }}
            ></div>
          </div>
          
          {/* 回覆率說明 */}
          <div className={`mt-2 px-3 py-1 rounded-full text-xs font-medium inline-block ${
            getReplyRateBgColor(replyStats.replyRate)
          } ${getReplyRateColor(replyStats.replyRate)}`}>
            {replyStats.replyRate >= 80 ? '優秀' :
             replyStats.replyRate >= 60 ? '良好' : '需要改善'}
          </div>
        </div>

        {/* 詳細統計 */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900">{replyStats.totalReceived}</div>
            <div className="text-sm text-gray-500">收到訊息</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">{replyStats.totalReplied}</div>
            <div className="text-sm text-gray-500">已回覆</div>
          </div>
        </div>

        {/* 平均回覆時間 */}
        {replyStats.averageReplyTime > 0 && (
          <div className="border-t border-gray-200 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">平均回覆時間</span>
              <span className="text-lg font-semibold text-blue-600">
                {formatReplyTime(replyStats.averageReplyTime)}
              </span>
            </div>
          </div>
        )}

        {/* 詳細訊息統計 */}
        {showDetailedStats && messageStats && (
          <div className="border-t border-gray-200 pt-4 mt-4">
            <h4 className="text-md font-medium text-gray-900 mb-3">訊息統計</h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <div className="text-xl font-bold text-blue-600">{messageStats.totalSent}</div>
                <div className="text-sm text-gray-500">已發送</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-purple-600">{messageStats.conversationCount}</div>
                <div className="text-sm text-gray-500">對話數</div>
              </div>
            </div>
            
            {messageStats.totalUnread > 0 && (
              <div className="mt-3 p-3 bg-yellow-50 rounded-lg">
                <div className="flex items-center">
                  <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <span className="ml-2 text-sm font-medium text-yellow-800">
                    您有 {messageStats.totalUnread} 則未讀訊息
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 提升建議 */}
        {replyStats.replyRate < 80 && (
          <div className="border-t border-gray-200 pt-4 mt-4">
            <div className="bg-blue-50 rounded-lg p-4">
              <h5 className="text-sm font-medium text-blue-900 mb-2">提升回覆率建議</h5>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• 盡快回覆收到的訊息</li>
                <li>• 設定訊息通知提醒</li>
                <li>• 定期檢查未讀訊息</li>
                {replyStats.averageReplyTime > 1440 && (
                  <li>• 嘗試在24小時內回覆訊息</li>
                )}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};