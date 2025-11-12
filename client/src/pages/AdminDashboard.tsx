import React, { useState, useEffect } from 'react';
import { adminService } from '../services/adminService';

interface DashboardStats {
  users: {
    total: number;
    employers: number;
    helpers: number;
    verified: number;
    newThisMonth: number;
    activeThisWeek: number;
  };
  profiles: {
    totalHelperProfiles: number;
    verifiedHelpers: number;
    profileCompleteness: {
      complete: number;
      incomplete: number;
      averageCompleteness: number;
    };
  };
  subscriptions: {
    activeSubscriptions: number;
    totalRevenue: number;
    monthlyRevenue: number;
    expiringSubscriptions: number;
  };
  activity: {
    totalMessages: number;
    messagesThisWeek: number;
    totalSearches: number;
    searchesThisWeek: number;
  };
  system: {
    serverStatus: 'healthy' | 'warning' | 'error';
    databaseConnections: number;
    uptime: number;
    lastBackup?: Date;
  };
}

interface SystemHealth {
  status: 'healthy' | 'warning' | 'error';
  checks: {
    database: boolean;
    redis: boolean;
    whatsapp: boolean;
    storage: boolean;
  };
  metrics: {
    responseTime: number;
    memoryUsage: number;
    cpuUsage: number;
  };
}

const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [statsData, healthData] = await Promise.all([
        adminService.getDashboardStats(),
        adminService.getSystemHealth()
      ]);
      
      setStats(statsData);
      setHealth(healthData);
      setError(null);
    } catch (err: any) {
      setError(err.message || '載入儀表板數據失敗');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return `$${(amount / 100).toFixed(2)}`;
  };

  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${days}天 ${hours}小時 ${minutes}分鐘`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'text-green-600 bg-green-100';
      case 'warning':
        return 'text-yellow-600 bg-yellow-100';
      case 'error':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 text-xl mb-4">載入失敗</div>
          <div className="text-gray-600 mb-4">{error}</div>
          <button
            onClick={loadDashboardData}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            重新載入
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* 標題 */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">管理員儀表板</h1>
          <p className="mt-2 text-gray-600">MaidLinks 平台營運概況</p>
        </div>

        {/* 系統狀態 */}
        {health && (
          <div className="mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900">系統狀態</h2>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(health.status)}`}>
                  {health.status === 'healthy' ? '正常' : health.status === 'warning' ? '警告' : '錯誤'}
                </span>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="text-center">
                  <div className={`w-4 h-4 rounded-full mx-auto mb-2 ${health.checks.database ? 'bg-green-500' : 'bg-red-500'}`}></div>
                  <div className="text-sm text-gray-600">資料庫</div>
                </div>
                <div className="text-center">
                  <div className={`w-4 h-4 rounded-full mx-auto mb-2 ${health.checks.redis ? 'bg-green-500' : 'bg-red-500'}`}></div>
                  <div className="text-sm text-gray-600">Redis</div>
                </div>
                <div className="text-center">
                  <div className={`w-4 h-4 rounded-full mx-auto mb-2 ${health.checks.whatsapp ? 'bg-green-500' : 'bg-red-500'}`}></div>
                  <div className="text-sm text-gray-600">WhatsApp</div>
                </div>
                <div className="text-center">
                  <div className={`w-4 h-4 rounded-full mx-auto mb-2 ${health.checks.storage ? 'bg-green-500' : 'bg-red-500'}`}></div>
                  <div className="text-sm text-gray-600">儲存</div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">響應時間: </span>
                  <span className="font-medium">{health.metrics.responseTime.toFixed(1)}ms</span>
                </div>
                <div>
                  <span className="text-gray-600">記憶體使用: </span>
                  <span className="font-medium">{health.metrics.memoryUsage.toFixed(1)}%</span>
                </div>
                <div>
                  <span className="text-gray-600">CPU 使用: </span>
                  <span className="font-medium">{health.metrics.cpuUsage.toFixed(1)}%</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 統計卡片 */}
        {stats && (
          <>
            {/* 用戶統計 */}
            <div className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">用戶統計</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-600">總用戶數</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.users.total.toLocaleString()}</p>
                    </div>
                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                      <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                      </svg>
                    </div>
                  </div>
                  <div className="mt-4 flex justify-between text-sm">
                    <span className="text-gray-600">僱主: {stats.users.employers}</span>
                    <span className="text-gray-600">外傭: {stats.users.helpers}</span>
                  </div>
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-600">已驗證用戶</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.users.verified.toLocaleString()}</p>
                    </div>
                    <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                      <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                  </div>
                  <div className="mt-4 text-sm text-gray-600">
                    驗證率: {((stats.users.verified / stats.users.total) * 100).toFixed(1)}%
                  </div>
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-600">本月新用戶</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.users.newThisMonth.toLocaleString()}</p>
                    </div>
                    <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                      <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                      </svg>
                    </div>
                  </div>
                  <div className="mt-4 text-sm text-gray-600">
                    本週活躍: {stats.users.activeThisWeek}
                  </div>
                </div>
              </div>
            </div>

            {/* 訂閱統計 */}
            <div className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">訂閱與收益</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-600">活躍訂閱</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.subscriptions.activeSubscriptions}</p>
                    </div>
                    <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                      <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                      </svg>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-600">總收益</p>
                      <p className="text-2xl font-bold text-gray-900">{formatCurrency(stats.subscriptions.totalRevenue)}</p>
                    </div>
                    <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                      <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                      </svg>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-600">本月收益</p>
                      <p className="text-2xl font-bold text-gray-900">{formatCurrency(stats.subscriptions.monthlyRevenue)}</p>
                    </div>
                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                      <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-600">即將到期</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.subscriptions.expiringSubscriptions}</p>
                    </div>
                    <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                      <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 活動統計 */}
            <div className="mb-8">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">平台活動</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-600">總訊息數</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.activity.totalMessages.toLocaleString()}</p>
                    </div>
                  </div>
                  <div className="mt-4 text-sm text-gray-600">
                    本週: {stats.activity.messagesThisWeek}
                  </div>
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-600">總搜尋次數</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.activity.totalSearches.toLocaleString()}</p>
                    </div>
                  </div>
                  <div className="mt-4 text-sm text-gray-600">
                    本週: {stats.activity.searchesThisWeek}
                  </div>
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-600">外傭檔案</p>
                      <p className="text-2xl font-bold text-gray-900">{stats.profiles.totalHelperProfiles}</p>
                    </div>
                  </div>
                  <div className="mt-4 text-sm text-gray-600">
                    已驗證: {stats.profiles.verifiedHelpers}
                  </div>
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-600">系統運行時間</p>
                      <p className="text-lg font-bold text-gray-900">{formatUptime(stats.system.uptime)}</p>
                    </div>
                  </div>
                  <div className="mt-4 text-sm text-gray-600">
                    {stats.system.lastBackup && `上次備份: ${new Date(stats.system.lastBackup).toLocaleDateString()}`}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* 快速操作 */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">快速操作</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <button 
              onClick={() => window.location.href = '/admin/users'}
              className="bg-white rounded-lg shadow p-4 text-left hover:shadow-md transition-shadow"
            >
              <div className="text-lg font-medium text-gray-900">用戶管理</div>
              <div className="text-sm text-gray-600 mt-1">查看和管理用戶帳戶</div>
            </button>
            
            <button 
              onClick={() => window.location.href = '/admin/content'}
              className="bg-white rounded-lg shadow p-4 text-left hover:shadow-md transition-shadow"
            >
              <div className="text-lg font-medium text-gray-900">內容審核</div>
              <div className="text-sm text-gray-600 mt-1">審核外傭檔案和內容</div>
            </button>
            
            <button 
              onClick={() => window.location.href = '/admin/customer-service'}
              className="bg-white rounded-lg shadow p-4 text-left hover:shadow-md transition-shadow"
            >
              <div className="text-lg font-medium text-gray-900">客服管理</div>
              <div className="text-sm text-gray-600 mt-1">處理用戶詢問和客服</div>
            </button>
            
            <button className="bg-white rounded-lg shadow p-4 text-left hover:shadow-md transition-shadow">
              <div className="text-lg font-medium text-gray-900">報表匯出</div>
              <div className="text-sm text-gray-600 mt-1">生成營運報表</div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;