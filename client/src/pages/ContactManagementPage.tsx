import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import ContactUnlockModal from '../components/ContactUnlockModal';
import UnlockedContactsList from '../components/UnlockedContactsList';
import { ContactInfo, UnlockStats } from '../types/contact';
import { contactService } from '../services/contactService';
import { subscriptionService } from '../services/subscriptionService';

const ContactManagementPage: React.FC = () => {
  const { user } = useAuth();
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [selectedHelper, setSelectedHelper] = useState<{ id: string; name: string } | null>(null);
  const [stats, setStats] = useState<UnlockStats | null>(null);
  const [subscriptionStatus, setSubscriptionStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    loadPageData();
  }, [refreshKey]);

  const loadPageData = async () => {
    setLoading(true);
    
    try {
      const [statsResult, subStatusResponse] = await Promise.all([
        contactService.getUnlockStats(),
        subscriptionService.getSubscriptionStatus()
      ]);

      setStats(statsResult);
      setSubscriptionStatus(subStatusResponse.data);

    } catch (error) {
      console.error('Failed to load page data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUnlockSuccess = (contactInfo: ContactInfo) => {
    // 重新載入資料以更新統計
    setRefreshKey(prev => prev + 1);
    setShowUnlockModal(false);
  };

  const handleTestUnlock = () => {
    // 模擬選擇一個外傭進行解鎖測試
    setSelectedHelper({
      id: 'test-helper-123',
      name: '測試外傭'
    });
    setShowUnlockModal(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 頁面標題 */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">聯繫方式管理</h1>
          <p className="mt-2 text-gray-600">
            管理您已解鎖的外傭聯繫方式，查看使用統計和訂閱狀態
          </p>
        </div>

        {/* 訂閱狀態卡片 */}
        {subscriptionStatus && (
          <div className="mb-8">
            <div className={`rounded-lg p-6 ${
              subscriptionStatus.hasValidSubscription 
                ? 'bg-green-50 border border-green-200' 
                : 'bg-yellow-50 border border-yellow-200'
            }`}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className={`text-lg font-medium ${
                    subscriptionStatus.hasValidSubscription ? 'text-green-800' : 'text-yellow-800'
                  }`}>
                    訂閱狀態
                  </h3>
                  <p className={`mt-1 ${
                    subscriptionStatus.hasValidSubscription ? 'text-green-600' : 'text-yellow-600'
                  }`}>
                    {subscriptionStatus.hasValidSubscription 
                      ? `有效訂閱 ${subscriptionStatus.daysRemaining !== undefined ? `(剩餘 ${subscriptionStatus.daysRemaining} 天)` : ''}`
                      : '無有效訂閱'
                    }
                  </p>
                </div>
                
                {!subscriptionStatus.hasValidSubscription && (
                  <button
                    onClick={() => window.location.href = '/subscription'}
                    className="bg-yellow-600 text-white px-4 py-2 rounded-md hover:bg-yellow-700"
                  >
                    查看訂閱方案
                  </button>
                )}

                {subscriptionStatus.hasValidSubscription && subscriptionStatus.daysRemaining <= 3 && (
                  <button
                    onClick={() => window.location.href = '/subscription'}
                    className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
                  >
                    續費訂閱
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 統計卡片 */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">有效解鎖</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.activeUnlocks}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                    <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">總解鎖數</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.totalUnlocks}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                    <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">電話解鎖</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.unlocksByMethod.phone || 0}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                    <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.885 3.488"/>
                    </svg>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">WhatsApp</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.unlocksByMethod.whatsapp || 0}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 測試按鈕 */}
        {subscriptionStatus?.hasValidSubscription && (
          <div className="mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">測試功能</h3>
              <p className="text-gray-600 mb-4">
                點擊下方按鈕測試聯繫方式解鎖功能
              </p>
              <button
                onClick={handleTestUnlock}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
              >
                測試解鎖聯繫方式
              </button>
            </div>
          </div>
        )}

        {/* 已解鎖聯繫方式列表 */}
        <UnlockedContactsList key={refreshKey} />

        {/* 解鎖模態框 */}
        {showUnlockModal && selectedHelper && (
          <ContactUnlockModal
            isOpen={showUnlockModal}
            onClose={() => setShowUnlockModal(false)}
            helperId={selectedHelper.id}
            helperName={selectedHelper.name}
            onUnlockSuccess={handleUnlockSuccess}
          />
        )}
      </div>
    </div>
  );
};

export default ContactManagementPage;