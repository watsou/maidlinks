import React from 'react';

interface MessageStatusProps {
  isRead: boolean;
  isSent: boolean;
  className?: string;
}

export const MessageStatus: React.FC<MessageStatusProps> = ({ 
  isRead, 
  isSent, 
  className = '' 
}) => {
  if (isRead) {
    return (
      <div className={`flex items-center ${className}`}>
        <svg className="w-4 h-4 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
        </svg>
        <svg className="w-4 h-4 text-blue-500 -ml-1" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
        </svg>
        <span className="text-xs text-blue-500 ml-1">已讀</span>
      </div>
    );
  }

  if (isSent) {
    return (
      <div className={`flex items-center ${className}`}>
        <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
        </svg>
        <span className="text-xs text-gray-400 ml-1">已發送</span>
      </div>
    );
  }

  return (
    <div className={`flex items-center ${className}`}>
      <div className="w-4 h-4 border-2 border-gray-300 border-t-transparent rounded-full animate-spin"></div>
      <span className="text-xs text-gray-400 ml-1">發送中</span>
    </div>
  );
};