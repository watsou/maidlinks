import React, { useState, useEffect } from 'react';
import { SubscriptionPlan, PaymentSession } from '../types/subscription';
import { subscriptionService } from '../services/subscriptionService';

interface PaymentModalProps {
  plan: SubscriptionPlan;
  onSuccess: () => void;
  onClose: () => void;
}

const PAYMENT_METHODS = [
  {
    id: 'credit_card',
    name: '信用卡',
    description: 'Visa, MasterCard, American Express',
    icon: '💳'
  },
  {
    id: 'paypal',
    name: 'PayPal',
    description: '使用 PayPal 帳戶付款',
    icon: '🅿️'
  },
  {
    id: 'alipay',
    name: '支付寶',
    description: '使用支付寶掃碼付款',
    icon: '🔵'
  },
  {
    id: 'wechat_pay',
    name: '微信支付',
    description: '使用微信掃碼付款',
    icon: '💚'
  },
  {
    id: 'bank_transfer',
    name: '銀行轉帳',
    description: '直接銀行轉帳',
    icon: '🏦'
  }
];

export const PaymentModal: React.FC<PaymentModalProps> = ({
  plan,
  onSuccess,
  onClose
}) => {
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('credit_card');
  const [loading, setLoading] = useState(false);
  const [paymentSession, setPaymentSession] = useState<PaymentSession | null>(null);
  const [error, setError] = useState<string>('');
  const [step, setStep] = useState<'select' | 'processing' | 'payment'>('select');

  const handlePayment = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await subscriptionService.createSubscription(
        plan.id,
        selectedPaymentMethod
      );

      if (!response.success) {
        setError(response.message);
        return;
      }

      if (response.data?.paymentSession) {
        setPaymentSession(response.data.paymentSession);
        setStep('payment');
      } else {
        // 直接成功（例如銀行轉帳）
        onSuccess();
      }

    } catch (error) {
      console.error('Payment failed:', error);
      setError('付款處理失敗，請稍後再試');
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentComplete = () => {
    onSuccess();
  };

  const renderPaymentMethodSelection = () => (
    <div>
      <h3 className="text-lg font-semibold text-gray-900 mb-4">
        選擇付款方式
      </h3>

      <div className="space-y-3 mb-6">
        {PAYMENT_METHODS.map((method) => (
          <label
            key={method.id}
            className={`
              flex items-center p-4 border rounded-lg cursor-pointer transition-colors
              ${selectedPaymentMethod === method.id
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 hover:border-gray-300'
              }
            `}
          >
            <input
              type="radio"
              name="paymentMethod"
              value={method.id}
              checked={selectedPaymentMethod === method.id}
              onChange={(e) => setSelectedPaymentMethod(e.target.value)}
              className="sr-only"
            />
            <span className="text-2xl mr-3">{method.icon}</span>
            <div className="flex-1">
              <div className="font-medium text-gray-900">{method.name}</div>
              <div className="text-sm text-gray-500">{method.description}</div>
            </div>
            {selectedPaymentMethod === method.id && (
              <svg className="w-5 h-5 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            )}
          </label>
        ))}
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-300 rounded-md">
          <p className="text-red-800 text-sm">{error}</p>
        </div>
      )}

      <div className="flex justify-end space-x-3">
        <button
          onClick={onClose}
          className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
        >
          取消
        </button>
        <button
          onClick={handlePayment}
          disabled={loading}
          className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? '處理中...' : `付款 ${subscriptionService.formatPrice(plan.price)}`}
        </button>
      </div>
    </div>
  );

  const renderPaymentInterface = () => {
    if (!paymentSession) return null;

    return (
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          完成付款
        </h3>

        {paymentSession.paymentUrl && (
          <div className="mb-6">
            <p className="text-gray-600 mb-4">請點擊下方連結完成付款：</p>
            <a
              href={paymentSession.paymentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              前往付款頁面
              <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          </div>
        )}

        {paymentSession.qrCode && (
          <div className="mb-6 text-center">
            <p className="text-gray-600 mb-4">請掃描 QR Code 完成付款：</p>
            <img
              src={paymentSession.qrCode}
              alt="Payment QR Code"
              className="mx-auto w-48 h-48 border border-gray-300 rounded-lg"
            />
          </div>
        )}

        {paymentSession.instructions && (
          <div className="mb-6 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-medium text-gray-900 mb-2">付款說明：</h4>
            <pre className="text-sm text-gray-700 whitespace-pre-wrap">
              {paymentSession.instructions}
            </pre>
          </div>
        )}

        <div className="flex justify-between items-center">
          <p className="text-sm text-gray-500">
            付款會話將在 {new Date(paymentSession.expiresAt).toLocaleTimeString('zh-TW')} 過期
          </p>
          <div className="space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
            >
              稍後付款
            </button>
            <button
              onClick={handlePaymentComplete}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
            >
              我已完成付款
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* 標題 */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">
              訂閱 {plan.name}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* 方案摘要 */}
          <div className="mb-6 p-4 bg-gray-50 rounded-lg">
            <div className="flex justify-between items-center mb-2">
              <span className="font-medium text-gray-900">{plan.name}</span>
              <span className="font-bold text-gray-900">
                {subscriptionService.formatPrice(plan.price)}
              </span>
            </div>
            <div className="text-sm text-gray-600">
              有效期：{subscriptionService.formatDuration(plan.duration)}
            </div>
            <div className="mt-2 space-y-1">
              {plan.features.map((feature, index) => (
                <div key={index} className="flex items-center text-sm text-gray-600">
                  <svg className="w-4 h-4 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  {feature}
                </div>
              ))}
            </div>
          </div>

          {/* 內容 */}
          {step === 'select' && renderPaymentMethodSelection()}
          {step === 'payment' && renderPaymentInterface()}
        </div>
      </div>
    </div>
  );
};