import React, { useState } from 'react';

interface ReplyRateDisplayProps {
  replyRate: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  showIcon?: boolean;
  className?: string;
}

export const ReplyRateDisplay: React.FC<ReplyRateDisplayProps> = ({
  replyRate,
  size = 'md',
  showLabel = true,
  showIcon = true,
  className = ''
}) => {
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

  const getReplyRateStatus = (rate: number): string => {
    if (rate >= 80) return '優秀';
    if (rate >= 60) return '良好';
    return '需改善';
  };

  const getSizeClasses = () => {
    switch (size) {
      case 'sm':
        return {
          container: 'px-2 py-1',
          text: 'text-xs',
          icon: 'w-3 h-3'
        };
      case 'lg':
        return {
          container: 'px-4 py-2',
          text: 'text-base',
          icon: 'w-5 h-5'
        };
      default:
        return {
          container: 'px-3 py-1.5',
          text: 'text-sm',
          icon: 'w-4 h-4'
        };
    }
  };

  const sizeClasses = getSizeClasses();

  return (
    <div className={`inline-flex items-center rounded-full font-medium ${
      sizeClasses.container
    } ${getReplyRateBgColor(replyRate)} ${getReplyRateColor(replyRate)} ${className}`}>
      {showIcon && (
        <svg 
          className={`${sizeClasses.icon} mr-1`} 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            strokeWidth={2} 
            d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" 
          />
        </svg>
      )}
      
      <span className={sizeClasses.text}>
        {replyRate.toFixed(1)}%
        {showLabel && (
          <span className="ml-1">
            ({getReplyRateStatus(replyRate)})
          </span>
        )}
      </span>
    </div>
  );
};

interface ReplyRateProgressProps {
  replyRate: number;
  showPercentage?: boolean;
  className?: string;
}

export const ReplyRateProgress: React.FC<ReplyRateProgressProps> = ({
  replyRate,
  showPercentage = true,
  className = ''
}) => {
  const getProgressColor = (rate: number): string => {
    if (rate >= 80) return 'bg-green-500';
    if (rate >= 60) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <div className={`w-full ${className}`}>
      {showPercentage && (
        <div className="flex justify-between items-center mb-1">
          <span className="text-sm font-medium text-gray-700">回覆率</span>
          <span className="text-sm font-medium text-gray-900">
            {replyRate.toFixed(1)}%
          </span>
        </div>
      )}
      
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          className={`h-2 rounded-full transition-all duration-300 ${getProgressColor(replyRate)}`}
          style={{ width: `${Math.min(replyRate, 100)}%` }}
        ></div>
      </div>
    </div>
  );
};

interface ReplyRateTooltipProps {
  replyRate: number;
  totalReceived: number;
  totalReplied: number;
  averageReplyTime?: number;
  children: React.ReactNode;
}

export const ReplyRateTooltip: React.FC<ReplyRateTooltipProps> = ({
  replyRate,
  totalReceived,
  totalReplied,
  averageReplyTime,
  children
}) => {
  const [showTooltip, setShowTooltip] = useState(false);

  const formatReplyTime = (minutes: number): string => {
    if (minutes < 60) {
      return `${Math.round(minutes)}分鐘`;
    } else if (minutes < 1440) {
      const hours = Math.round(minutes / 60);
      return `${hours}小時`;
    } else {
      const days = Math.round(minutes / 1440);
      return `${days}天`;
    }
  };

  return (
    <div 
      className="relative inline-block"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      {children}
      
      {showTooltip && (
        <div className="absolute z-10 w-64 p-3 bg-gray-900 text-white text-sm rounded-lg shadow-lg bottom-full left-1/2 transform -translate-x-1/2 mb-2">
          <div className="space-y-2">
            <div className="flex justify-between">
              <span>回覆率:</span>
              <span className="font-semibold">{replyRate.toFixed(1)}%</span>
            </div>
            <div className="flex justify-between">
              <span>收到訊息:</span>
              <span>{totalReceived}</span>
            </div>
            <div className="flex justify-between">
              <span>已回覆:</span>
              <span>{totalReplied}</span>
            </div>
            {averageReplyTime && averageReplyTime > 0 && (
              <div className="flex justify-between">
                <span>平均回覆時間:</span>
                <span>{formatReplyTime(averageReplyTime)}</span>
              </div>
            )}
          </div>
          
          {/* 箭頭 */}
          <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
        </div>
      )}
    </div>
  );
};