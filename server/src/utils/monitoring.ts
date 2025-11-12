import { logger } from './logger';
import { ErrorStats } from './errors';

// 系統監控類
export class SystemMonitor {
  private static instance: SystemMonitor;
  private metrics: Map<string, any> = new Map();
  private startTime: number = Date.now();

  private constructor() {
    this.initializeMetrics();
    this.startPeriodicReporting();
  }

  public static getInstance(): SystemMonitor {
    if (!SystemMonitor.instance) {
      SystemMonitor.instance = new SystemMonitor();
    }
    return SystemMonitor.instance;
  }

  private initializeMetrics(): void {
    this.metrics.set('requests', {
      total: 0,
      success: 0,
      errors: 0,
      averageResponseTime: 0
    });

    this.metrics.set('users', {
      activeUsers: 0,
      newRegistrations: 0,
      loginAttempts: 0,
      successfulLogins: 0
    });

    this.metrics.set('system', {
      uptime: 0,
      memoryUsage: 0,
      cpuUsage: 0
    });
  }

  // 記錄請求指標
  public recordRequest(success: boolean, responseTime: number): void {
    const requests = this.metrics.get('requests');
    requests.total++;
    
    if (success) {
      requests.success++;
    } else {
      requests.errors++;
    }

    // 計算平均響應時間
    requests.averageResponseTime = 
      (requests.averageResponseTime * (requests.total - 1) + responseTime) / requests.total;

    this.metrics.set('requests', requests);
  }

  // 記錄用戶活動
  public recordUserActivity(activity: 'registration' | 'login_attempt' | 'login_success'): void {
    const users = this.metrics.get('users');
    
    switch (activity) {
      case 'registration':
        users.newRegistrations++;
        break;
      case 'login_attempt':
        users.loginAttempts++;
        break;
      case 'login_success':
        users.successfulLogins++;
        break;
    }

    this.metrics.set('users', users);
  }

  // 更新活躍用戶數
  public updateActiveUsers(count: number): void {
    const users = this.metrics.get('users');
    users.activeUsers = count;
    this.metrics.set('users', users);
  }

  // 更新系統指標
  public updateSystemMetrics(): void {
    const system = this.metrics.get('system');
    
    system.uptime = Date.now() - this.startTime;
    system.memoryUsage = process.memoryUsage();
    
    // CPU 使用率（簡化版本）
    const usage = process.cpuUsage();
    system.cpuUsage = (usage.user + usage.system) / 1000000; // 轉換為秒

    this.metrics.set('system', system);
  }

  // 獲取所有指標
  public getMetrics(): Record<string, any> {
    this.updateSystemMetrics();
    return Object.fromEntries(this.metrics);
  }

  // 獲取健康狀態
  public getHealthStatus(): {
    status: 'healthy' | 'degraded' | 'unhealthy';
    checks: Record<string, boolean>;
    metrics: Record<string, any>;
  } {
    const metrics = this.getMetrics();
    const errorStats = ErrorStats.getStats();
    
    const checks = {
      uptime: metrics.system.uptime > 0,
      memory: this.checkMemoryUsage(metrics.system.memoryUsage),
      errorRate: this.checkErrorRate(errorStats),
      responseTime: metrics.requests.averageResponseTime < 2000 // 2秒以下
    };

    const healthyChecks = Object.values(checks).filter(Boolean).length;
    const totalChecks = Object.keys(checks).length;

    let status: 'healthy' | 'degraded' | 'unhealthy';
    if (healthyChecks === totalChecks) {
      status = 'healthy';
    } else if (healthyChecks >= totalChecks * 0.7) {
      status = 'degraded';
    } else {
      status = 'unhealthy';
    }

    return {
      status,
      checks,
      metrics: {
        ...metrics,
        errors: errorStats
      }
    };
  }

  private checkMemoryUsage(memoryUsage: any): boolean {
    // 檢查記憶體使用是否超過 80%
    const totalMemory = memoryUsage.heapTotal;
    const usedMemory = memoryUsage.heapUsed;
    return (usedMemory / totalMemory) < 0.8;
  }

  private checkErrorRate(errorStats: Record<string, number>): boolean {
    const totalErrors = Object.values(errorStats).reduce((sum, count) => sum + count, 0);
    const requests = this.metrics.get('requests');
    
    if (requests.total === 0) return true;
    
    const errorRate = totalErrors / requests.total;
    return errorRate < 0.05; // 錯誤率低於 5%
  }

  // 定期報告
  private startPeriodicReporting(): void {
    setInterval(() => {
      const health = this.getHealthStatus();
      
      logger.info('System Health Report', {
        status: health.status,
        metrics: health.metrics,
        category: 'system_health'
      });

      // 如果系統不健康，記錄警告
      if (health.status !== 'healthy') {
        logger.warn('System Health Degraded', {
          status: health.status,
          failedChecks: Object.entries(health.checks)
            .filter(([_, passed]) => !passed)
            .map(([check]) => check)
        });
      }
    }, 300000); // 每 5 分鐘報告一次
  }

  // 重置指標
  public resetMetrics(): void {
    this.initializeMetrics();
    ErrorStats.resetStats();
    logger.info('Metrics Reset', { category: 'system_monitoring' });
  }
}

// 性能監控裝飾器
export function performanceMonitor(target: any, propertyName: string, descriptor: PropertyDescriptor) {
  const method = descriptor.value;

  descriptor.value = async function (...args: any[]) {
    const start = Date.now();
    const monitor = SystemMonitor.getInstance();

    try {
      const result = await method.apply(this, args);
      const duration = Date.now() - start;
      
      monitor.recordRequest(true, duration);
      
      logger.performance(`${target.constructor.name}.${propertyName}`, duration);
      
      return result;
    } catch (error: any) {
      const duration = Date.now() - start;
      monitor.recordRequest(false, duration);
      
      logger.error(`Performance Monitor - ${target.constructor.name}.${propertyName}`, error, {
        duration,
        args: args.length
      });
      
      throw error;
    }
  };

  return descriptor;
}

// 業務指標追蹤
export class BusinessMetrics {
  private static metrics = new Map<string, number>();

  // 記錄業務事件
  public static recordEvent(event: string, value: number = 1): void {
    const current = this.metrics.get(event) || 0;
    this.metrics.set(event, current + value);

    logger.business('Business Metric', {
      event,
      value,
      total: current + value
    });
  }

  // 獲取業務指標
  public static getMetrics(): Record<string, number> {
    return Object.fromEntries(this.metrics);
  }

  // 重置業務指標
  public static resetMetrics(): void {
    this.metrics.clear();
  }

  // 常用業務事件
  public static recordUserRegistration(userType: 'employer' | 'helper'): void {
    this.recordEvent(`user_registration_${userType}`);
    this.recordEvent('user_registration_total');
  }

  public static recordSuccessfulLogin(userType: 'employer' | 'helper'): void {
    this.recordEvent(`login_success_${userType}`);
    this.recordEvent('login_success_total');
  }

  public static recordProfileCompletion(userType: 'employer' | 'helper'): void {
    this.recordEvent(`profile_completion_${userType}`);
  }

  public static recordSearch(filters: any): void {
    this.recordEvent('search_performed');
    
    // 記錄搜尋篩選器使用情況
    Object.keys(filters).forEach(filter => {
      if (filters[filter]) {
        this.recordEvent(`search_filter_${filter}`);
      }
    });
  }

  public static recordMessage(): void {
    this.recordEvent('message_sent');
  }

  public static recordFileUpload(fileType: string): void {
    this.recordEvent(`file_upload_${fileType}`);
    this.recordEvent('file_upload_total');
  }
}

// 警報系統
export class AlertSystem {
  private static thresholds = {
    errorRate: 0.05, // 5%
    responseTime: 2000, // 2秒
    memoryUsage: 0.8, // 80%
    diskUsage: 0.9 // 90%
  };

  public static checkThresholds(): void {
    const monitor = SystemMonitor.getInstance();
    const health = monitor.getHealthStatus();

    // 檢查錯誤率
    if (!health.checks.errorRate) {
      this.triggerAlert('HIGH_ERROR_RATE', {
        current: 'Above threshold',
        threshold: this.thresholds.errorRate
      });
    }

    // 檢查響應時間
    if (!health.checks.responseTime) {
      this.triggerAlert('SLOW_RESPONSE_TIME', {
        current: health.metrics.requests.averageResponseTime,
        threshold: this.thresholds.responseTime
      });
    }

    // 檢查記憶體使用
    if (!health.checks.memory) {
      this.triggerAlert('HIGH_MEMORY_USAGE', {
        current: health.metrics.system.memoryUsage,
        threshold: this.thresholds.memoryUsage
      });
    }
  }

  private static triggerAlert(type: string, details: any): void {
    logger.error('System Alert Triggered', new Error(`Alert: ${type}`), {
      alertType: type,
      details,
      timestamp: new Date().toISOString(),
      category: 'system_alert'
    });

    // 這裡可以整合外部警報系統
    // 例如：郵件、Slack、簡訊等
  }
}

// 導出單例實例
export const systemMonitor = SystemMonitor.getInstance();

export default {
  SystemMonitor,
  performanceMonitor,
  BusinessMetrics,
  AlertSystem,
  systemMonitor
};