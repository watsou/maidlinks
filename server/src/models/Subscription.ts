import { db } from '../config/database';
import { QueryResult } from 'pg';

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

export class SubscriptionModel {
  /**
   * 創建訂閱方案
   */
  static async createPlan(planData: Omit<SubscriptionPlan, 'id' | 'createdAt' | 'updatedAt'>): Promise<SubscriptionPlan> {
    const query = `
      INSERT INTO subscription_plans (name, duration, price, currency, features, is_active)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;
    
    const values = [
      planData.name,
      planData.duration,
      planData.price,
      planData.currency,
      JSON.stringify(planData.features),
      planData.isActive
    ];

    const result: QueryResult = await db.query(query, values);
    return this.mapSubscriptionPlan(result.rows[0]);
  }

  /**
   * 獲取所有活躍的訂閱方案
   */
  static async getActivePlans(): Promise<SubscriptionPlan[]> {
    const query = `
      SELECT * FROM subscription_plans 
      WHERE is_active = true 
      ORDER BY duration ASC
    `;
    
    const result: QueryResult = await db.query(query);
    return result.rows.map((row: any) => this.mapSubscriptionPlan(row));
  }

  /**
   * 根據 ID 獲取訂閱方案
   */
  static async getPlanById(planId: string): Promise<SubscriptionPlan | null> {
    const query = `SELECT * FROM subscription_plans WHERE id = $1`;
    const result: QueryResult = await db.query(query, [planId]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return this.mapSubscriptionPlan(result.rows[0]);
  }

  /**
   * 創建用戶訂閱
   */
  static async createUserSubscription(subscriptionData: Omit<UserSubscription, 'id' | 'createdAt' | 'updatedAt'>): Promise<UserSubscription> {
    const query = `
      INSERT INTO user_subscriptions (user_id, plan_id, status, start_date, end_date, payment_id, payment_method, auto_renew)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;
    
    const values = [
      subscriptionData.userId,
      subscriptionData.planId,
      subscriptionData.status,
      subscriptionData.startDate,
      subscriptionData.endDate,
      subscriptionData.paymentId,
      subscriptionData.paymentMethod,
      subscriptionData.autoRenew
    ];

    const result: QueryResult = await db.query(query, values);
    return this.mapUserSubscription(result.rows[0]);
  }

  /**
   * 獲取用戶當前活躍訂閱
   */
  static async getUserActiveSubscription(userId: string): Promise<UserSubscription | null> {
    const query = `
      SELECT us.*, sp.name as plan_name, sp.features as plan_features
      FROM user_subscriptions us
      JOIN subscription_plans sp ON us.plan_id = sp.id
      WHERE us.user_id = $1 
        AND us.status = 'active' 
        AND us.end_date > NOW()
      ORDER BY us.end_date DESC
      LIMIT 1
    `;
    
    const result: QueryResult = await db.query(query, [userId]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return this.mapUserSubscription(result.rows[0]);
  }

  /**
   * 獲取用戶所有訂閱歷史
   */
  static async getUserSubscriptionHistory(userId: string): Promise<UserSubscription[]> {
    const query = `
      SELECT us.*, sp.name as plan_name, sp.features as plan_features
      FROM user_subscriptions us
      JOIN subscription_plans sp ON us.plan_id = sp.id
      WHERE us.user_id = $1
      ORDER BY us.created_at DESC
    `;
    
    const result: QueryResult = await db.query(query, [userId]);
    return result.rows.map((row: any) => this.mapUserSubscription(row));
  }

  /**
   * 更新訂閱狀態
   */
  static async updateSubscriptionStatus(subscriptionId: string, status: UserSubscription['status']): Promise<UserSubscription | null> {
    const query = `
      UPDATE user_subscriptions 
      SET status = $1, updated_at = NOW()
      WHERE id = $2
      RETURNING *
    `;
    
    const result: QueryResult = await db.query(query, [status, subscriptionId]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return this.mapUserSubscription(result.rows[0]);
  }

  /**
   * 檢查用戶是否有有效訂閱
   */
  static async hasValidSubscription(userId: string): Promise<boolean> {
    const subscription = await this.getUserActiveSubscription(userId);
    return subscription !== null;
  }

  /**
   * 創建付款記錄
   */
  static async createPayment(paymentData: Omit<Payment, 'id' | 'createdAt' | 'updatedAt'>): Promise<Payment> {
    const query = `
      INSERT INTO payments (user_id, subscription_id, amount, currency, status, payment_method, payment_gateway, gateway_transaction_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;
    
    const values = [
      paymentData.userId,
      paymentData.subscriptionId,
      paymentData.amount,
      paymentData.currency,
      paymentData.status,
      paymentData.paymentMethod,
      paymentData.paymentGateway,
      paymentData.gatewayTransactionId
    ];

    const result: QueryResult = await db.query(query, values);
    return this.mapPayment(result.rows[0]);
  }

  /**
   * 更新付款狀態
   */
  static async updatePaymentStatus(paymentId: string, status: Payment['status'], gatewayTransactionId?: string): Promise<Payment | null> {
    const query = `
      UPDATE payments 
      SET status = $1, gateway_transaction_id = $2, updated_at = NOW()
      WHERE id = $3
      RETURNING *
    `;
    
    const result: QueryResult = await db.query(query, [status, gatewayTransactionId, paymentId]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return this.mapPayment(result.rows[0]);
  }

  /**
   * 獲取即將到期的訂閱（用於提醒）
   */
  static async getExpiringSubscriptions(daysBeforeExpiry: number = 3): Promise<UserSubscription[]> {
    const query = `
      SELECT us.*, sp.name as plan_name, u.phone_number, u.user_type
      FROM user_subscriptions us
      JOIN subscription_plans sp ON us.plan_id = sp.id
      JOIN users u ON us.user_id = u.id
      WHERE us.status = 'active' 
        AND us.end_date > NOW()
        AND us.end_date <= NOW() + INTERVAL '${daysBeforeExpiry} days'
      ORDER BY us.end_date ASC
    `;
    
    const result: QueryResult = await db.query(query);
    return result.rows.map((row: any) => this.mapUserSubscription(row));
  }

  /**
   * 映射資料庫行到 SubscriptionPlan 物件
   */
  private static mapSubscriptionPlan(row: any): SubscriptionPlan {
    return {
      id: row.id,
      name: row.name,
      duration: row.duration,
      price: row.price,
      currency: row.currency,
      features: typeof row.features === 'string' ? JSON.parse(row.features) : row.features,
      isActive: row.is_active,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at)
    };
  }

  /**
   * 映射資料庫行到 UserSubscription 物件
   */
  private static mapUserSubscription(row: any): UserSubscription {
    return {
      id: row.id,
      userId: row.user_id,
      planId: row.plan_id,
      status: row.status,
      startDate: new Date(row.start_date),
      endDate: new Date(row.end_date),
      paymentId: row.payment_id,
      paymentMethod: row.payment_method,
      autoRenew: row.auto_renew,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at)
    };
  }

  /**
   * 映射資料庫行到 Payment 物件
   */
  private static mapPayment(row: any): Payment {
    return {
      id: row.id,
      userId: row.user_id,
      subscriptionId: row.subscription_id,
      amount: row.amount,
      currency: row.currency,
      status: row.status,
      paymentMethod: row.payment_method,
      paymentGateway: row.payment_gateway,
      gatewayTransactionId: row.gateway_transaction_id,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at)
    };
  }
}

export default SubscriptionModel;