import React, { useState } from 'react';
import { HelperProfile } from '../types';
import { messagingService } from '../services/messagingService';
import { useAuth } from '../contexts/AuthContext';

interface ContactHelperModalProps {
  helper: HelperProfile;
  isOpen: boolean;
  onClose: () => void;
}

const ContactHelperModal: React.FC<ContactHelperModalProps> = ({
  helper,
  isOpen,
  onClose
}) => {
  const { user } = useAuth();
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSendMessage = async () => {
    if (!message.trim() || !user) return;

    setSending(true);
    setError(null);
    
    try {
      await messagingService.sendMessage(helper.userId, message.trim());
      
      setSent(true);
      setTimeout(() => {
        onClose();
        setMessage('');
        setSent(false);
        setError(null);
      }, 2000);
    } catch (error) {
      console.error('Send message error:', error);
      setError(error instanceof Error ? error.message : '發送訊息失敗');
    } finally {
      setSending(false);
    }
  };

  const handleClose = () => {
    if (!sending) {
      onClose();
      setMessage('');
      setSent(false);
      setError(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        {/* 背景遮罩 */}
        <div
          className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"
          onClick={handleClose}
        ></div>

        {/* 模態框內容 */}
        <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
          {sent ? (
            // 發送成功狀態
            <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
              <div className="text-center">
                <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
                  <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h3 className="text-lg leading-6 font-medium text-gray-900 mb-2">
                  訊息已發送
                </h3>
                <p className="text-sm text-gray-600">
                  您的訊息已成功發送給 {helper.personalInfo.name}
                </p>
              </div>
            </div>
          ) : (
            // 發送訊息表單
            <>
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <div className="sm:flex sm:items-start">
                  <div className="mt-3 text-center sm:mt-0 sm:text-left w-full">
                    <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                      聯繫 {helper.personalInfo.name}
                    </h3>
                    
                    {/* 外傭基本資訊 */}
                    <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="flex-shrink-0">
                          {helper.photos.length > 0 ? (
                            <img
                              src={helper.photos.find(p => p.isProfilePhoto)?.url || helper.photos[0].url}
                              alt={helper.personalInfo.name}
                              className="w-10 h-10 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                              <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                              </svg>
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{helper.personalInfo.name}</p>
                          <p className="text-sm text-gray-600">
                            {helper.personalInfo.nationality} • {helper.workExperience.yearsOfExperience} 年經驗
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* 錯誤訊息 */}
                    {error && (
                      <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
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

                    {/* 訊息輸入 */}
                    <div className="mb-4">
                      <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-2">
                        訊息內容
                      </label>
                      <textarea
                        id="message"
                        rows={4}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="請輸入您想要詢問的內容..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        disabled={sending}
                      />
                      <div className="mt-1 text-right">
                        <span className={`text-xs ${message.length > 500 ? 'text-red-500' : 'text-gray-500'}`}>
                          {message.length}/500
                        </span>
                      </div>
                    </div>

                    {/* 快速訊息模板 */}
                    <div className="mb-4">
                      <p className="text-sm font-medium text-gray-700 mb-2">快速訊息：</p>
                      <div className="space-y-2">
                        {[
                          '您好，我對您的服務很感興趣，想了解更多詳情。',
                          '請問您目前有空檔嗎？我們可以安排面談。',
                          '能否分享一些您的工作經驗和專長？'
                        ].map((template, index) => (
                          <button
                            key={index}
                            onClick={() => setMessage(template)}
                            className="block w-full text-left px-3 py-2 text-sm text-gray-700 bg-gray-50 hover:bg-gray-100 rounded-md transition-colors"
                            disabled={sending}
                          >
                            {template}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 按鈕區域 */}
              <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                <button
                  type="button"
                  onClick={handleSendMessage}
                  disabled={!message.trim() || message.length > 500 || sending}
                  className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {sending ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      發送中...
                    </>
                  ) : (
                    '發送訊息'
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={sending}
                  className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  取消
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ContactHelperModal;