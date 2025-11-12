import { SubscriptionPlan, UserSubscription, PaymentSession } from '../types/subscription';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message: string;
  errors?: Array<{ field: string; message: string }>;
}

export interface SubscriptionStatusResponse {
  hasValidSubscription: boolean;
  subscription?: UserSubscription;
  daysRemaining?: number;
}

export interface CreateSubscriptionResponse {
  subscription: UserSubscription;
  payment: any;
  paymentSession: PaymentSession;
}

class SubscriptionService {
  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('authToken');
    return {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` })
    };
  }

  /**
   * 獲取所有可用的訂閱方案
   */
  async getPlans(): Promise<ApiResponse<SubscriptionPlan[]>> {
    try {
      const response = await fetch(`${API_BASE_URL}/subscriptions/plans`, {
        method: 'GET',
        headers: this.getAuthHeaders()
      });

      return await response.json();
    } catch (error) {
      console.error('Failed to get subscription plans:', error);
      return {
        success: false,
        message: '獲取訂閱方案失敗'
      };
    }
  }

  /**
   * 創建訂閱
   */
  async createSubscription(
    planId: string,
    paymentMethod: string
  ): Promise<ApiResponse<CreateSubscriptionResponse>> {
    try {
      const response = await fetch(`${API_BASE_URL}/subscriptions`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          planId,
          paymentMethod
        })
      });

      return await response.json();
    } catch (error) {
      console.error('Failed to create subscription:', error);
      return {
        success: false,
        message: '創建訂閱失敗'
      };
    }
  }

  /**
   * 獲取用戶訂閱狀態
   */
  async getSubscriptionStatus(): Promise<ApiResponse<SubscriptionStatusResponse>> {
    try {
      const response = await fetch(`${API_BASE_URL}/subscriptions/status`, {
        method: 'GET',
        headers: this.getAuthHeaders()
      });

      return await response.json();
    } catch (error) {
      console.error('Failed to get subscription status:', error);
      return {
        success: false,
        message: '獲取訂閱狀態失敗'
      };
    }
  }

  /**
   * 獲取用戶訂閱歷史
   */
  async getSubscriptionHistory(): Promise<ApiResponse<UserSubscription[]>> {
    try {
      const response = await fetch(`${API_BASE_URL}/subscriptions/history`, {
        method: 'GET',
        headers: this.getAuthHeaders()
      });

      return await response.json();
    } catch (error) {
      console.error('Failed to get subscription history:', error);
      return {
        success: false,
        message: '獲取訂閱歷史失敗'
      };
    }
  }

  /**
   * 計算訂閱價格
   */
  async calculatePrice(
    planId: string,
    taxRate: number = 0
  ): Promise<ApiResponse<{
    plan: SubscriptionPlan;
    pricing: {
      subtotal: number;
      tax: number;
      total: number;
      currency: string;
    };
  }>> {
    try {
      const response = await fetch(`${API_BASE_URL}/subscriptions/calculate-price`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          planId,
          taxRate
        })
      });

      return await response.json();
    } catch (error) {
      console.error('Failed to calculate subscription price:', error);
      return {
        success: false,
        message: '計算訂閱價格失敗'
      };
    }
  }

  /**
   * 取消訂閱
   */
  async cancelSubscription(subscriptionId: string): Promise<ApiResponse<UserSubscription>> {
    try {
      const response = await fetch(`${API_BASE_URL}/subscriptions/${subscriptionId}/cancel`, {
        method: 'POST',
        headers: this.getAuthHeaders()
      });

      return await response.json();
    } catch (error) {
      console.error('Failed to cancel subscription:', error);
      return {
        success: false,
        message: '取消訂閱失敗'
      };
    }
  }

  /**
   * 處理付款成功
   */
  async handlePaymentSuccess(
    paymentId: string,
    gatewayTransactionId: string
  ): Promise<ApiResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/subscriptions/payment/success`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          paymentId,
          gatewayTransactionId
        })
      });

      return await response.json();
    } catch (error) {
      console.error('Failed to handle payment success:', error);
      return {
        success: false,
        message: '處理付款成功失敗'
      };
    }
  }

  /**
   * 處理付款失敗
   */
  async handlePaymentFailure(
    paymentId: string,
    reason?: string
  ): Promise<ApiResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/subscriptions/payment/failure`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          paymentId,
          reason
        })
      });

      return await response.json();
    } catch (error) {
      console.error('Failed to handle payment failure:', error);
      return {
        success: false,
        message: '處理付款失敗'
      };
    }
  }

  /**
   * 格式化價格顯示
   */
  formatPrice(amount: number, currency: string = 'HKD'): string {
    const price = amount / 100; // 轉換分為元
    
    switch (currency) {
      case 'HKD':
        return `HK$${price.toFixed(2)}`;
      case 'USD':
        return `$${price.toFixed(2)}`;
      case 'CNY':
        return `¥${price.toFixed(2)}`;
      default:
        return `${price.toFixed(2)} ${currency}`;
    }
  }

  /**
   * 格式化訂閱期間
   */
  formatDuration(days: number): string {
    if (days < 7) {
      return `${days} 天`;
    } else if (days < 30) {
      const weeks = Math.floor(days / 7);
      const remainingDays = days % 7;
      if (remainingDays === 0) {
        return `${weeks} 週`;
      } else {
        return `${weeks} 週 ${remainingDays} 天`;
      }
    } else {
      const months = Math.floor(days / 30);
      const remainingDays = days % 30;
      if (remainingDays === 0) {
        return `${months} 個月`;
      } else {
        return `${months} 個月 ${remainingDays} 天`;
      }
    }
  }

  /**
   * 檢查訂閱是否即將到期
   */
  isSubscriptionExpiringSoon(daysRemaining?: number): boolean {
    return daysRemaining !== undefined && daysRemaining <= 7;
  }

  /**
   * 獲取訂閱狀態顯示文字
   */
  getSubscriptionStatusText(status: string): string {
    const statusMap: Record<string, string> = {
      'pending': '待付款',
      'active': '使用中',
      'expired': '已過期',
      'cancelled': '已取消'
    };

    return statusMap[status] || status;
  }

  /**
   * 獲取訂閱狀態顏色
   */
  getSubscriptionStatusColor(status: string): string {
    const colorMap: Record<string, string> = {
      'pending': 'text-yellow-600 bg-yellow-100',
      'active': 'text-green-600 bg-green-100',
      'expired': 'text-red-600 bg-red-100',
      'cancelled': 'text-gray-600 bg-gray-100'
    };

    return colorMap[status] || 'text-gray-600 bg-gray-100';
  }
}

export const subscriptionService = new SubscriptionService();