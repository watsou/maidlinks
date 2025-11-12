import React, { useState, useEffect } from 'react';
import { adminService } from '../services/adminService';

interface ReportType {
  type: string;
  name: string;
  description: string;
}

interface ReportData {
  users?: any;
  subscriptions?: any;
  activity?: any;
  profiles?: any;
  system?: any;
}

interface ReportFilters {
  startDate?: string;
  endDate?: string;
  userType?: 'employer' | 'helper';
  nationality?: string;
  subscriptionPlan?: string;
}

const ReportsPage: React.FC = () => {
  const [reportTypes, setReportTypes] = useState<ReportType[]>([]);
  const [selectedReportType, setSelectedReportType] = useState<string>('users');
  const [reportData, setReportData] = useState<ReportData>({});
  const [filters, setFilters] = useState<ReportFilters>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportLoading, setExportLoading] = useState(false);

  useEffect(() => {
    loadReportTypes();
  }, []);

  const loadReportTypes = async () => {
    try {
      const types = await adminService.getReportTypes();
      setReportTypes(types);
    } catch (err: any) {
      setError(err.message || '載入報表類型失敗');
    }
  };

  const generateReport = async () => {
    try {
      setLoading(true);
      setError(null);
      
      let report;
      switch (selectedReportType) {
        case 'users':
          report = await adminService.generateUserReport(filters);
          break;
        case 'subscriptions':
          report = await adminService.generateSubscriptionReport(filters);
          break;
        case 'activity':
          report = await adminService.generateActivityReport(filters);
          break;
        case 'profiles':
          report = await adminService.generateProfileReport(filters);
          break;
        case 'system':
          report = await adminService.generateSystemReport();
          break;
        default:
          throw new Error('無效的報表類型');
      }
      
      setReportData({ [selectedReportType]: report });
    } catch (err: any) {
      setError(err.message || '生成報表失敗');
    } finally {
      setLoading(false);
    }
  };

  const exportReport = async (format: 'csv' | 'json' | 'pdf') => {
    try {
      setExportLoading(true);
      const result = await adminService.exportReport({
        reportType: selectedReportType,
        format,
        filters
      });
      
      // 觸發下載
      const fileName = result.filePath.split('/').pop();
      if (fileName) {
        window.open(`/api/admin/reports/download/${fileName}`, '_blank');
      }
    } catch (err: any) {
      setError(err.message || '匯出報表失敗');
    } finally {
      setExportLoading(false);
    }
  };

  const handleFilterChange = (key: keyof ReportFilters, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined
    }));
  };

  const renderUserReport = (data: any) => {
    if (!data) return null;

    return (
      <div className="space-y-6">
        {/* 基本統計 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-lg shadow">
            <h4 className="text-sm font-medium text-gray-600">總用戶數</h4>
            <p className="text-2xl font-bold text-gray-900">{data.totalUsers?.toLocaleString()}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <h4 className="text-sm font-medium text-gray-600">新用戶數</h4>
            <p className="text-2xl font-bold text-green-600">{data.newUsers?.toLocaleString()}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <h4 className="text-sm font-medium text-gray-600">活躍用戶數</h4>
            <p className="text-2xl font-bold text-blue-600">{data.activeUsers?.toLocaleString()}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <h4 className="text-sm font-medium text-gray-600">已驗證用戶</h4>
            <p className="text-2xl font-bold text-purple-600">{data.verifiedUsers?.toLocaleString()}</p>
          </div>
        </div>

        {/* 用戶類型分布 */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h4 className="text-lg font-medium text-gray-900 mb-4">用戶類型分布</h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center">
              <p className="text-sm text-gray-600">僱主</p>
              <p className="text-xl font-bold text-blue-600">{data.usersByType?.employers}</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-600">外傭</p>
              <p className="text-xl font-bold text-green-600">{data.usersByType?.helpers}</p>
            </div>
          </div>
        </div>

        {/* 按國籍統計 */}
        {data.usersByNationality && data.usersByNationality.length > 0 && (
          <div className="bg-white p-6 rounded-lg shadow">
            <h4 className="text-lg font-medium text-gray-900 mb-4">按國籍統計（外傭）</h4>
            <div className="space-y-2">
              {data.usersByNationality.map((item: any, index: number) => (
                <div key={index} className="flex justify-between items-center">
                  <span className="text-gray-700">{item.nationality}</span>
                  <span className="font-medium">{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 註冊趨勢 */}
        {data.registrationTrend && data.registrationTrend.length > 0 && (
          <div className="bg-white p-6 rounded-lg shadow">
            <h4 className="text-lg font-medium text-gray-900 mb-4">註冊趨勢（過去30天）</h4>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {data.registrationTrend.map((item: any, index: number) => (
                <div key={index} className="flex justify-between items-center">
                  <span className="text-gray-700">{new Date(item.date).toLocaleDateString()}</span>
                  <span className="font-medium">{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderSubscriptionReport = (data: any) => {
    if (!data) return null;

    return (
      <div className="space-y-6">
        {/* 基本統計 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-lg shadow">
            <h4 className="text-sm font-medium text-gray-600">總訂閱數</h4>
            <p className="text-2xl font-bold text-gray-900">{data.totalSubscriptions?.toLocaleString()}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <h4 className="text-sm font-medium text-gray-600">活躍訂閱</h4>
            <p className="text-2xl font-bold text-green-600">{data.activeSubscriptions?.toLocaleString()}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <h4 className="text-sm font-medium text-gray-600">總收益</h4>
            <p className="text-2xl font-bold text-blue-600">${(data.totalRevenue / 100)?.toFixed(2)}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <h4 className="text-sm font-medium text-gray-600">流失率</h4>
            <p className="text-2xl font-bold text-red-600">{data.churnRate?.toFixed(1)}%</p>
          </div>
        </div>

        {/* 按方案統計 */}
        {data.subscriptionsByPlan && data.subscriptionsByPlan.length > 0 && (
          <div className="bg-white p-6 rounded-lg shadow">
            <h4 className="text-lg font-medium text-gray-900 mb-4">按方案統計</h4>
            <div className="space-y-2">
              {data.subscriptionsByPlan.map((item: any, index: number) => (
                <div key={index} className="flex justify-between items-center">
                  <span className="text-gray-700">{item.planType}</span>
                  <div className="text-right">
                    <div className="font-medium">{item.count} 個訂閱</div>
                    <div className="text-sm text-gray-600">${(item.revenue / 100).toFixed(2)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 收益趨勢 */}
        {data.revenueTrend && data.revenueTrend.length > 0 && (
          <div className="bg-white p-6 rounded-lg shadow">
            <h4 className="text-lg font-medium text-gray-900 mb-4">收益趨勢（過去30天）</h4>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {data.revenueTrend.map((item: any, index: number) => (
                <div key={index} className="flex justify-between items-center">
                  <span className="text-gray-700">{new Date(item.date).toLocaleDateString()}</span>
                  <div className="text-right">
                    <div className="font-medium">${(item.revenue / 100).toFixed(2)}</div>
                    <div className="text-sm text-gray-600">{item.subscriptions} 個訂閱</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderActivityReport = (data: any) => {
    if (!data) return null;

    return (
      <div className="space-y-6">
        {/* 基本統計 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-lg shadow">
            <h4 className="text-sm font-medium text-gray-600">總訊息數</h4>
            <p className="text-2xl font-bold text-gray-900">{data.totalMessages?.toLocaleString()}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <h4 className="text-sm font-medium text-gray-600">總搜尋次數</h4>
            <p className="text-2xl font-bold text-blue-600">{data.totalSearches?.toLocaleString()}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <h4 className="text-sm font-medium text-gray-600">檔案瀏覽數</h4>
            <p className="text-2xl font-bold text-green-600">{data.totalProfileViews?.toLocaleString()}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <h4 className="text-sm font-medium text-gray-600">平均回覆率</h4>
            <p className="text-2xl font-bold text-purple-600">{data.averageReplyRate?.toFixed(1)}%</p>
          </div>
        </div>

        {/* 最活躍用戶 */}
        {data.topActiveUsers && data.topActiveUsers.length > 0 && (
          <div className="bg-white p-6 rounded-lg shadow">
            <h4 className="text-lg font-medium text-gray-900 mb-4">最活躍用戶</h4>
            <div className="space-y-2">
              {data.topActiveUsers.map((user: any, index: number) => (
                <div key={index} className="flex justify-between items-center">
                  <span className="text-gray-700">{user.userName}</span>
                  <div className="text-right">
                    <div className="font-medium">{user.messageCount} 訊息</div>
                    <div className="text-sm text-gray-600">{user.searchCount} 搜尋</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderProfileReport = (data: any) => {
    if (!data) return null;

    return (
      <div className="space-y-6">
        {/* 基本統計 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-lg shadow">
            <h4 className="text-sm font-medium text-gray-600">總檔案數</h4>
            <p className="text-2xl font-bold text-gray-900">{data.totalProfiles?.toLocaleString()}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <h4 className="text-sm font-medium text-gray-600">已驗證檔案</h4>
            <p className="text-2xl font-bold text-green-600">{data.verifiedProfiles?.toLocaleString()}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <h4 className="text-sm font-medium text-gray-600">平均完整度</h4>
            <p className="text-2xl font-bold text-blue-600">{data.averageCompleteness?.toFixed(1)}%</p>
          </div>
        </div>

        {/* 按國籍統計 */}
        {data.profilesByNationality && data.profilesByNationality.length > 0 && (
          <div className="bg-white p-6 rounded-lg shadow">
            <h4 className="text-lg font-medium text-gray-900 mb-4">按國籍統計</h4>
            <div className="space-y-2">
              {data.profilesByNationality.map((item: any, index: number) => (
                <div key={index} className="flex justify-between items-center">
                  <span className="text-gray-700">{item.nationality}</span>
                  <span className="font-medium">{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 按經驗等級統計 */}
        {data.profilesByExperience && data.profilesByExperience.length > 0 && (
          <div className="bg-white p-6 rounded-lg shadow">
            <h4 className="text-lg font-medium text-gray-900 mb-4">按經驗等級統計</h4>
            <div className="space-y-2">
              {data.profilesByExperience.map((item: any, index: number) => (
                <div key={index} className="flex justify-between items-center">
                  <span className="text-gray-700">{item.experienceLevel}</span>
                  <span className="font-medium">{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderSystemReport = (data: any) => {
    if (!data) return null;

    const formatUptime = (seconds: number) => {
      const days = Math.floor(seconds / 86400);
      const hours = Math.floor((seconds % 86400) / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      return `${days}天 ${hours}小時 ${minutes}分鐘`;
    };

    const formatBytes = (bytes: number) => {
      const sizes = ['Bytes', 'KB', 'MB', 'GB'];
      if (bytes === 0) return '0 Bytes';
      const i = Math.floor(Math.log(bytes) / Math.log(1024));
      return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
    };

    return (
      <div className="space-y-6">
        {/* 基本統計 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-lg shadow">
            <h4 className="text-sm font-medium text-gray-600">系統運行時間</h4>
            <p className="text-lg font-bold text-gray-900">{formatUptime(data.uptime)}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <h4 className="text-sm font-medium text-gray-600">總 API 調用</h4>
            <p className="text-2xl font-bold text-blue-600">{data.totalApiCalls?.toLocaleString()}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <h4 className="text-sm font-medium text-gray-600">平均響應時間</h4>
            <p className="text-2xl font-bold text-green-600">{data.averageResponseTime?.toFixed(1)}ms</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <h4 className="text-sm font-medium text-gray-600">錯誤率</h4>
            <p className="text-2xl font-bold text-red-600">{data.errorRate?.toFixed(2)}%</p>
          </div>
        </div>

        {/* 儲存使用情況 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white p-4 rounded-lg shadow">
            <h4 className="text-sm font-medium text-gray-600">資料庫大小</h4>
            <p className="text-xl font-bold text-gray-900">{formatBytes(data.databaseSize)}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <h4 className="text-sm font-medium text-gray-600">儲存使用量</h4>
            <p className="text-xl font-bold text-gray-900">{formatBytes(data.storageUsage)}</p>
          </div>
        </div>
      </div>
    );
  };

  const renderReportContent = () => {
    const data = reportData[selectedReportType as keyof ReportData];
    
    switch (selectedReportType) {
      case 'users':
        return renderUserReport(data);
      case 'subscriptions':
        return renderSubscriptionReport(data);
      case 'activity':
        return renderActivityReport(data);
      case 'profiles':
        return renderProfileReport(data);
      case 'system':
        return renderSystemReport(data);
      default:
        return <div className="text-gray-500">請選擇報表類型並生成報表</div>;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* 標題 */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">報表和統計</h1>
          <p className="mt-2 text-gray-600">生成和匯出平台營運報表</p>
        </div>

        {/* 報表類型選擇和篩選器 */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 報表類型選擇 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                報表類型
              </label>
              <select
                value={selectedReportType}
                onChange={(e) => setSelectedReportType(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {reportTypes.map((type) => (
                  <option key={type.type} value={type.type}>
                    {type.name}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-sm text-gray-500">
                {reportTypes.find(t => t.type === selectedReportType)?.description}
              </p>
            </div>

            {/* 篩選器 */}
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    開始日期
                  </label>
                  <input
                    type="date"
                    value={filters.startDate || ''}
                    onChange={(e) => handleFilterChange('startDate', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    結束日期
                  </label>
                  <input
                    type="date"
                    value={filters.endDate || ''}
                    onChange={(e) => handleFilterChange('endDate', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {selectedReportType === 'users' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    用戶類型
                  </label>
                  <select
                    value={filters.userType || ''}
                    onChange={(e) => handleFilterChange('userType', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">全部</option>
                    <option value="employer">僱主</option>
                    <option value="helper">外傭</option>
                  </select>
                </div>
              )}

              {(selectedReportType === 'profiles' || selectedReportType === 'users') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    國籍
                  </label>
                  <input
                    type="text"
                    placeholder="例如：印尼"
                    value={filters.nationality || ''}
                    onChange={(e) => handleFilterChange('nationality', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}

              {selectedReportType === 'subscriptions' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    訂閱方案
                  </label>
                  <select
                    value={filters.subscriptionPlan || ''}
                    onChange={(e) => handleFilterChange('subscriptionPlan', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">全部</option>
                    <option value="2_weeks">2週方案</option>
                    <option value="1_month">1個月方案</option>
                    <option value="2_months">2個月方案</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* 操作按鈕 */}
          <div className="mt-6 flex flex-wrap gap-4">
            <button
              onClick={generateReport}
              disabled={loading}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
            >
              {loading && (
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              )}
              生成報表
            </button>

            {reportData[selectedReportType as keyof ReportData] && (
              <div className="flex gap-2">
                <button
                  onClick={() => exportReport('csv')}
                  disabled={exportLoading}
                  className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 disabled:opacity-50"
                >
                  匯出 CSV
                </button>
                <button
                  onClick={() => exportReport('json')}
                  disabled={exportLoading}
                  className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 disabled:opacity-50"
                >
                  匯出 JSON
                </button>
                <button
                  onClick={() => exportReport('pdf')}
                  disabled={exportLoading}
                  className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 disabled:opacity-50"
                >
                  匯出 PDF
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 錯誤訊息 */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-red-800">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* 報表內容 */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">
            {reportTypes.find(t => t.type === selectedReportType)?.name || '報表結果'}
          </h2>
          {renderReportContent()}
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;