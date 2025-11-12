import React, { useState, useEffect } from 'react';
import { ContactInfo, UnlockContactRequest } from '../types/contact';
import { contactService } from '../services/contactService';
import { subscriptionService } from '../services/subscriptionService';

interface ContactUnlockModalProps {
  isOpen: boolean;
  onClose: () => void;
  helperId: string;
  helperName: string;
  onUnlockSuccess?: (contactInfo: ContactInfo) => void;
}

const ContactUnlockModal: React.FC<ContactUnlockModalProps> = ({
  isOpen,
  onClose,
  helperId,
  helperName,
  onUnlockSuccess
}) => {
  const [loading, setLoading] = useState(false);
  const [contactInfo, setContactInfo] = useState<ContactInfo | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<'phone' | 'email' | 'whatsapp'>('phone');
  const [hasValidSubscription, setHasValidSubscription] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] = useState<any>(null);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      checkSubscriptionAndContactStatus();
    }
  }, [isOpen, helperId]);

  const checkSubscriptionAndContactStatus = async () => {
    setLoading(true);
    setError('');

    try {
      // 檢查訂閱狀態
      const subStatusResponse = await subscriptionService.getSubscriptionStatus();
      const subStatus = subStatusResponse.data;
      setSubscriptionStatus(subStatus);
      setHasValidSubscription(subStatus?.hasValidSubscription || false);

      // 檢查聯繫方式狀態
      const contactStatus = await contactService.getHelperContactInfo(helperId);
      setContactInfo(contactStatus);

    } catch (error: any) {
      setError(error.message || '檢查狀態失敗');
    } finally {
      setLoading(false);
    }
  };

  const handleUnlock = async () => {
    if (!hasValidSubscription) {
      setError('您需要有效的訂閱才能解鎖聯繫方式');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const request: UnlockContactRequest = {
        helperId,
        contactMethod: selectedMethod
      };

      const result = await contactService.unlockContact(request);

      if (result.success && result.contactInfo) {
        setContactInfo(result.contactInfo);
        onUnlockSuccess?.(result.contactInfo);
      } else {
        setError(result.message || '解鎖失敗');
      }

    } catch (error: any) {
      setError(error.message || '解鎖聯繫方式失敗');
    } finally {
      setLoading(false);
    }
  };

  const formatContactInfo = (info: ContactInfo) => {
    return contactService.formatContactInfo(info);
  };

  const getRenewalWarning = () => {
    if (contactInfo && contactService.shouldShowRenewalReminder(contactInfo)) {
      return contactService.getRenewalReminderMessage(contactInfo);
    }
    return '';
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">聯繫方式</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mb-4">
          <p className="text-gray-600 mb-2">外傭姓名：{helperName}</p>
        </div>

        {loading && (
          <div className="flex justify-center py-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3 mb-4">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        {!hasValidSubscription && !loading && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-4">
            <h3 className="font-medium text-yellow-800 mb-2">需要訂閱</h3>
            <p className="text-yellow-700 text-sm mb-3">
              您需要有效的訂閱才能解鎖外傭的聯繫方式。
            </p>
            <button
              onClick={() => {
                onClose();
                // 導向訂閱頁面
                window.location.href = '/subscription';
              }}
              className="bg-yellow-600 text-white px-4 py-2 rounded-md text-sm hover:bg-yellow-700"
            >
              查看訂閱方案
            </button>
          </div>
        )}

        {contactInfo?.isUnlocked && (
          <div className="bg-green-50 border border-green-200 rounded-md p-4 mb-4">
            <h3 className="font-medium text-green-800 mb-3">聯繫方式已解鎖</h3>
            
            {(() => {
              const formatted = formatContactInfo(contactInfo);
              return (
                <div className="space-y-2">
                  {formatted.displayPhone && (
                    <div className="flex items-center">
                      <span className="text-sm text-green-700 font-medium w-16">電話：</span>
                      <span className="text-green-800">{formatted.displayPhone}</span>
                      <button
                        onClick={() => window.open(`tel:${formatted.displayPhone}`)}
                        className="ml-2 text-green-600 hover:text-green-800"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                        </svg>
                      </button>
                    </div>
                  )}
                  
                  {formatted.displayEmail && (
                    <div className="flex items-center">
                      <span className="text-sm text-green-700 font-medium w-16">郵箱：</span>
                      <span className="text-green-800">{formatted.displayEmail}</span>
                      <button
                        onClick={() => window.open(`mailto:${formatted.displayEmail}`)}
                        className="ml-2 text-green-600 hover:text-green-800"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                      </button>
                    </div>
                  )}
                  
                  {formatted.displayWhatsApp && (
                    <div className="flex items-center">
                      <span className="text-sm text-green-700 font-medium w-16">WhatsApp：</span>
                      <span className="text-green-800">{formatted.displayWhatsApp}</span>
                      <button
                        onClick={() => window.open(`https://wa.me/${formatted.displayWhatsApp?.replace(/\D/g, '')}`)}
                        className="ml-2 text-green-600 hover:text-green-800"
                      >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.885 3.488"/>
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}

            {getRenewalWarning() && (
              <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded">
                <p className="text-yellow-700 text-xs">{getRenewalWarning()}</p>
              </div>
            )}
          </div>
        )}

        {hasValidSubscription && !contactInfo?.isUnlocked && !loading && (
          <div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                選擇聯繫方式類型
              </label>
              <select
                value={selectedMethod}
                onChange={(e) => setSelectedMethod(e.target.value as 'phone' | 'email' | 'whatsapp')}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="phone">電話號碼</option>
                <option value="email">電子郵件</option>
                <option value="whatsapp">WhatsApp</option>
              </select>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-md p-3 mb-4">
              <p className="text-blue-700 text-sm">
                解鎖後您將可以直接聯繫這位外傭。在您的訂閱期間內，您可以無限次查看已解鎖的聯繫方式。
              </p>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                取消
              </button>
              <button
                onClick={handleUnlock}
                disabled={loading}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? '解鎖中...' : '解鎖聯繫方式'}
              </button>
            </div>
          </div>
        )}

        {subscriptionStatus && hasValidSubscription && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-500">
              訂閱狀態：有效 
              {subscriptionStatus.daysRemaining !== undefined && (
                <span className="ml-1">
                  (剩餘 {subscriptionStatus.daysRemaining} 天)
                </span>
              )}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ContactUnlockModal;