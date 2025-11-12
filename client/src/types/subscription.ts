export interface SubscriptionPlan {
  id: string;
  name: string;
  duration: number; // 天數
  price: number; // 價格（分為單位）
  currency: string;
  features: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserSubscription {
  id: string;
  userId: string;
  planId: string;
  status: 'active' | 'expired' | 'cancelled' | 'pending';
  startDate: Date;
  endDate: Date;
  paymentId?: string;
  paymentMethod?: string;
  autoRenew: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Payment {
  id: string;
  userId: string;
  subscriptionId: string;
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  paymentMethod: string;
  paymentGateway: string;
  gatewayTransactionId?: string;
  gatewayResponse?: any;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaymentSession {
  sessionId: string;
  paymentUrl?: string;
  qrCode?: string;
  expiresAt: Date;
  instructions?: string;
}

export interface PaymentMethod {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
}

export interface SubscriptionFeature {
  id: string;
  name: string;
  description: string;
  icon?: string;
}

export interface PricingCalculation {
  subtotal: number;
  tax: number;
  total: number;
  currency: string;
  processingFee?: number;
}