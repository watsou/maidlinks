import React from 'react';
import { useNavigate } from 'react-router-dom';

interface MessageLimitPromptProps {
  messageCount: number;
  remainingMessages: number;
  onClose?: () => void;
}

const MessageLimitPrompt: React.FC<MessageLimitPromptProps> = ({
  messageCount,
  remainingMessages,
  onClose
}) => {
  const navigate = useNavigate();

  const handleSubscribe = () => {
    navigate('/subscription');
  };

  if (remainingMessages > 0) {
    // 顯示剩餘訊息提示
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3 flex-1">
            <h3 className="text-sm font-medium text-yellow-800">
              免費訊息額度提醒
            </h3>
            <div className="mt-2 text-sm text-yellow-700">
              <p>
                您已使用 {messageCount}/3 次免費訊息。還剩 <strong>{remainingMessages}</strong> 次機會。
              </p>
              <p className="mt-1">
                訂閱後可享無限次訊息，並查看外傭的完整回覆內容。
              </p>
            </div>
            <div className="mt-4">
              <button
                onClick={handleSubscribe}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-yellow-800 bg-yellow-100 hover:bg-yellow-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500"
              >
                查看訂閱方案
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 顯示訊息限制已達提示
  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
      <div className="flex items-start">
        <div className="flex-shrink-0">
          <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
        </div>
        <div className="ml-3 flex-1">
          <h3 className="text-sm font-medium text-red-800">
            已達到免費訊息限制
          </h3>
          <div className="mt-2 text-sm text-red-700">
            <p>
              您已使用完 3 次免費訊息額度。
            </p>
            <p className="mt-2">
              <strong>訂閱後可享受：</strong>
            </p>
            <ul className="list-disc list-inside mt-1 space-y-1">
              <li>無限次發送訊息</li>
              <li>訊息內容可包含聯繫方式</li>
              <li>查看外傭的完整回覆內容</li>
              <li>無限次搜尋和查看外傭檔案</li>
              <li>解鎖外傭的聯繫方式</li>
            </ul>
          </div>
          <div className="mt-4 flex space-x-3">
            <button
              onClick={handleSubscribe}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
            >
              立即訂閱
            </button>
            {onClose && (
              <button
                onClick={onClose}
                className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
              >
                稍後再說
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MessageLimitPrompt;
