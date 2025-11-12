import React from 'react';
import { SubscriptionPlan } from '../types/subscription';
import { subscriptionService } from '../services/subscriptionService';

interface SubscriptionPlansProps {
  plans: SubscriptionPlan[];
  currentPlan?: string;
  onSelectPlan: (plan: SubscriptionPlan) => void;
  disabled?: boolean;
}

export const SubscriptionPlans: React.FC<SubscriptionPlansProps> = ({
  plans,
  currentPlan,
  onSelectPlan,
  disabled = false
}) => {
  const getPopularPlan = () => {
    // 1個月方案設為推薦
    return plans.find(plan => plan.duration === 30);
  };

  const popularPlan = getPopularPlan();

  return (
    <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
      {plans.map((plan) => {
        const isPopular = plan.id === popularPlan?.id;
        const isCurrent = plan.id === currentPlan;
        const pricePerDay = plan.price / plan.duration / 100;

        return (
          <div
            key={plan.id}
            className={`
              relative bg-white rounded-lg shadow-sm border-2 transition-all duration-200
              ${isPopular ? 'border-blue-500 transform scale-105' : 'border-gray-200'}
              ${isCurrent ? 'ring-2 ring-green-500' : ''}
              ${disabled && !isCurrent ? 'opacity-50' : 'hover:shadow-lg'}
            `}
          >
            {/* 推薦標籤 */}
            {isPopular && (
              <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                <span className="bg-blue-500 text-white px-4 py-1 rounded-full text-sm font-medium">
                  推薦方案
                </span>
              </div>
            )}

            {/* 當前方案標籤 */}
            {isCurrent && (
              <div className="absolute -top-3 right-4">
                <span className="bg-green-500 text-white px-3 py-1 rounded-full text-sm font-medium">
                  當前方案
                </span>
              </div>
            )}

            <div className="p-6">
              {/* 方案名稱 */}
              <div className="text-center mb-6">
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  {plan.name}
                </h3>
                <div className="text-3xl font-bold text-gray-900">
                  {subscriptionService.formatPrice(plan.price)}
                </div>
                <div className="text-sm text-gray-500 mt-1">
                  {subscriptionService.formatDuration(plan.duration)}
                </div>
                <div className="text-xs text-gray-400 mt-1">
                  平均每日 {subscriptionService.formatPrice(Math.round(pricePerDay * 100))}
                </div>
              </div>

              {/* 功能列表 */}
              <div className="space-y-3 mb-6">
                {plan.features.map((feature, index) => (
                  <div key={index} className="flex items-center">
                    <svg
                      className="w-5 h-5 text-green-500 mr-3 flex-shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    <span className="text-gray-700 text-sm">{feature}</span>
                  </div>
                ))}
              </div>

              {/* 選擇按鈕 */}
              <button
                onClick={() => onSelectPlan(plan)}
                disabled={disabled && !isCurrent}
                className={`
                  w-full py-3 px-4 rounded-lg font-medium transition-colors duration-200
                  ${isCurrent
                    ? 'bg-green-100 text-green-700 cursor-default'
                    : disabled
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : isPopular
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-gray-900 text-white hover:bg-gray-800'
                  }
                `}
              >
                {isCurrent ? '當前方案' : disabled ? '已有訂閱' : '選擇方案'}
              </button>

              {/* 方案優勢 */}
              {isPopular && (
                <div className="mt-4 text-center">
                  <div className="text-xs text-blue-600 font-medium">
                    🔥 最受歡迎的選擇
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};