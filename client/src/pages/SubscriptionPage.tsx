import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { subscriptionService } from '../services/subscriptionService';
import { SubscriptionPlan, UserSubscription } from '../types/subscription';
import { SubscriptionPlans } from '../components/SubscriptionPlans';
import { SubscriptionStatus } from '../components/SubscriptionStatus';
import { PaymentModal } from '../components/PaymentModal';

export const SubscriptionPage: React.FC = () => {
  const { user } = useAuth();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [currentSubscription, setCurrentSubscription] = useState<UserSubscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [hasValidSubscription, setHasValidSubscription] = useState(false);
  const [daysRemaining, setDaysRemaining] = useState<number | undefined>();

  useEffect(() => {
    loadSubscriptionData();
  }, []);

  const loadSubscriptionData = async () => {
    try {
      setLoading(true);
      
      // 載入訂閱方案
      const plansResponse = await subscriptionService.getPlans();
      if (plansResponse.success) {
        setPlans(plansResponse.data);
      }

      // 載入用戶訂閱狀態
      if (user) {
        const statusResponse = await subscriptionService.getSubscriptionStatus();
        if (statusResponse.success) {
          setHasValidSubscription(statusResponse.data.hasValidSubscription);
          setCurrentSubscription(statusResponse.data.subscription);
          setDaysRemaining(statusResponse.data.daysRemaining);
        }
      }
    } catch (error) {
      console.error('Failed to load subscription data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPlan = (plan: SubscriptionPlan) => {
    if (!user) {
      // 導向登入頁面
      window.location.href = '/login';
      return;
    }

    setSelectedPlan(plan);
    setShowPaymentModal(true);
  };

  const handlePaymentSuccess = () => {
    setShowPaymentModal(false);
    setSelectedPlan(null);
    loadSubscriptionData(); // 重新載入訂閱狀態
  };

  const handleCancelSubscription = async () => {
    if (!currentSubscription) return;

    try {
      const response = await subscriptionService.cancelSubscription(currentSubscription.id);
      if (response.success) {
        alert('訂閱已成功取消');
        loadSubscriptionData();
      } else {
        alert('取消訂閱失敗：' + response.message);
      }
    } catch (error) {
      console.error('Failed to cancel subscription:', error);
      alert('取消訂閱失敗');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">載入中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            訂閱方案
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            選擇適合您的訂閱方案，在有效期內無限次搜尋和取得外傭聯繫方式
          </p>
        </div>

        {/* 當前訂閱狀態 */}
        {user && (
          <div className="mb-8">
            <SubscriptionStatus
              hasValidSubscription={hasValidSubscription}
              subscription={currentSubscription}
              daysRemaining={daysRemaining}
              onCancel={handleCancelSubscription}
            />
          </div>
        )}

        {/* 訂閱方案 */}
        <SubscriptionPlans
          plans={plans}
          currentPlan={currentSubscription?.planId}
          onSelectPlan={handleSelectPlan}
          disabled={hasValidSubscription}
        />

        {/* 付款彈窗 */}
        {showPaymentModal && selectedPlan && (
          <PaymentModal
            plan={selectedPlan}
            onSuccess={handlePaymentSuccess}
            onClose={() => {
              setShowPaymentModal(false);
              setSelectedPlan(null);
            }}
          />
        )}

        {/* 功能說明 */}
        <div className="mt-12 bg-white rounded-lg shadow-sm p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
            訂閱包含的功能
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">無限次搜尋</h3>
              <p className="text-gray-600 text-sm">在訂閱期內可以無限次搜尋外傭</p>
            </div>
            
            <div className="text-center">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">取得聯繫方式</h3>
              <p className="text-gray-600 text-sm">可以取得外傭的電話號碼等聯繫方式</p>
            </div>
            
            <div className="text-center">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">平台內訊息</h3>
              <p className="text-gray-600 text-sm">可以透過平台與外傭進行溝通</p>
            </div>
          </div>
        </div>

        {/* 常見問題 */}
        <div className="mt-12 bg-white rounded-lg shadow-sm p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
            常見問題
          </h2>
          <div className="space-y-6">
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                Q: 訂閱後可以立即使用所有功能嗎？
              </h3>
              <p className="text-gray-600">
                A: 是的，付款成功後立即啟用訂閱，您可以馬上開始搜尋和聯繫外傭。
              </p>
            </div>
            
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                Q: 可以隨時取消訂閱嗎？
              </h3>
              <p className="text-gray-600">
                A: 可以的，您可以隨時取消訂閱，但已付費用不會退還，服務會持續到訂閱期結束。
              </p>
            </div>
            
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                Q: 支援哪些付款方式？
              </h3>
              <p className="text-gray-600">
                A: 我們支援信用卡、PayPal、支付寶、微信支付和銀行轉帳等多種付款方式。
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};