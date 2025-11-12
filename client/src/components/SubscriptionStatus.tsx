import React from 'react';
import { UserSubscription } from '../types/subscription';
import { subscriptionService } from '../services/subscriptionService';

interface SubscriptionStatusProps {
  hasValidSubscription: boolean;
  subscription?: UserSubscription | null;
  daysRemaining?: number;
  onCancel?: () => void;
}

export const SubscriptionStatus: React.FC<SubscriptionStatusProps> = ({
  hasValidSubscription,
  subscription,
  daysRemaining,
  onCancel
}) => {
  if (!hasValidSubscription || !subscription) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
        <div className="flex items-center">
          <svg className="w-6 h-6 text-yellow-600 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <div>
            <h3 className="text-lg font-semibold text-yellow-800">
              您目前沒有有效的訂閱
            </h3>
            <p className="text-yellow-700 mt-1">
              請選擇訂閱方案以開始使用完整功能
            </p>
          </div>
        </div>
      </div>
    );
  }

  const isExpiringSoon = subscriptionService.isSubscriptionExpiringSoon(daysRemaining);
  const statusColor = subscriptionService.getSubscriptionStatusColor(subscription.status);
  const statusText = subscriptionService.getSubscriptionStatusText(subscription.status);

  return (
    <div className={`
      border rounded-lg p-6
      ${subscription.status === 'active' 
        ? isExpiringSoon 
          ? 'bg-yellow-50 border-yellow-200' 
          : 'bg-green-50 border-green-200'
        : 'bg-gray-50 border-gray-200'
      }
    `}>
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <div className={`
            w-3 h-3 rounded-full mr-3
            ${subscription.status === 'active' ? 'bg-green-500' : 'bg-gray-400'}
          `}></div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              訂閱狀態
            </h3>
            <div className="flex items-center mt-1">
              <span className={`
                inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                ${statusColor}
              `}>
                {statusText}
              </span>
              {daysRemaining !== undefined && subscription.status === 'active' && (
                <span className="ml-3 text-sm text-gray-600">
                  剩餘 {daysRemaining} 天
                </span>
              )}
            </div>
          </div>
        </div>

        {subscription.status === 'active' && onCancel && (
          <button
            onClick={onCancel}
            className="text-red-600 hover:text-red-800 text-sm font-medium"
          >
            取消訂閱
          </button>
        )}
      </div>

      {/* 訂閱詳情 */}
      <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
        <div>
          <span className="text-gray-500">開始日期</span>
          <div className="font-medium">
            {new Date(subscription.startDate).toLocaleDateString('zh-TW')}
          </div>
        </div>
        <div>
          <span className="text-gray-500">結束日期</span>
          <div className="font-medium">
            {new Date(subscription.endDate).toLocaleDateString('zh-TW')}
          </div>
        </div>
        <div>
          <span className="text-gray-500">付款方式</span>
          <div className="font-medium">
            {subscription.paymentMethod || '未知'}
          </div>
        </div>
        <div>
          <span className="text-gray-500">自動續費</span>
          <div className="font-medium">
            {subscription.autoRenew ? '已開啟' : '已關閉'}
          </div>
        </div>
      </div>

      {/* 到期提醒 */}
      {isExpiringSoon && subscription.status === 'active' && (
        <div className="mt-4 p-3 bg-yellow-100 border border-yellow-300 rounded-md">
          <div className="flex items-center">
            <svg className="w-5 h-5 text-yellow-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <span className="text-yellow-800 text-sm font-medium">
              您的訂閱即將在 {daysRemaining} 天後到期，請及時續費以繼續使用服務。
            </span>
          </div>
        </div>
      )}

      {/* 已過期提醒 */}
      {subscription.status === 'expired' && (
        <div className="mt-4 p-3 bg-red-100 border border-red-300 rounded-md">
          <div className="flex items-center">
            <svg className="w-5 h-5 text-red-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <span className="text-red-800 text-sm font-medium">
              您的訂閱已過期，請重新訂閱以繼續使用完整功能。
            </span>
          </div>
        </div>
      )}
    </div>
  );
};