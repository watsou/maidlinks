import React, { useState, useEffect } from 'react';
import { adminService } from '../services/adminService';

interface ScheduledReport {
  id: string;
  name: string;
  reportType: string;
  schedule: string;
  format: string;
  filters?: any;
  recipients: string[];
  isActive: boolean;
  lastRun?: Date;
  nextRun?: Date;
  createdAt: Date;
}

interface ReportExecution {
  id: string;
  scheduledReportId: string;
  status: 'running' | 'completed' | 'failed';
  startTime: Date;
  endTime?: Date;
  filePath?: string;
  errorMessage?: string;
  fileSize?: number;
}

interface CronExample {
  expression: string;
  description: string;
}

const ScheduledReportsPage: React.FC = () => {
  const [scheduledReports, setScheduledReports] = useState<ScheduledReport[]>([]);
  const [executions, setExecutions] = useState<ReportExecution[]>([]);
  const [cronExamples, setCronExamples] = useState<CronExample[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingReport, setEditingReport] = useState<ScheduledReport | null>(null);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);

  // 表單狀態
  const [formData, setFormData] = useState({
    name: '',
    reportType: 'users',
    schedule: '',
    format: 'csv',
    recipients: '',
    isActive: true,
    filters: {}
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [reportsData, executionsData, cronData] = await Promise.all([
        adminService.getScheduledReports(),
        adminService.getReportExecutions(),
        adminService.getCronExamples()
      ]);
      
      setScheduledReports(reportsData.reports);
      setExecutions(executionsData.executions);
      setCronExamples(cronData);
      setError(null);
    } catch (err: any) {
      setError(err.message || '載入數據失敗');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const reportData = {
        ...formData,
        recipients: formData.recipients.split(',').map(email => email.trim()).filter(email => email)
      };
      
      await adminService.createScheduledReport(reportData);
      setShowCreateModal(false);
      resetForm();
      loadData();
    } catch (err: any) {
      setError(err.message || '創建排程報表失敗');
    }
  };

  const handleUpdateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReport) return;

    try {
      const updates = {
        ...formData,
        recipients: formData.recipients.split(',').map(email => email.trim()).filter(email => email)
      };
      
      await adminService.updateScheduledReport(editingReport.id, updates);
      setEditingReport(null);
      resetForm();
      loadData();
    } catch (err: any) {
      setError(err.message || '更新排程報表失敗');
    }
  };

  const handleDeleteReport = async (reportId: string) => {
    if (!confirm('確定要刪除這個排程報表嗎？')) return;

    try {
      await adminService.deleteScheduledReport(reportId);
      loadData();
    } catch (err: any) {
      setError(err.message || '刪除排程報表失敗');
    }
  };

  const handleExecuteNow = async (reportId: string) => {
    try {
      await adminService.executeScheduledReport(reportId);
      alert('報表執行已開始，請稍後查看執行歷史');
      loadData();
    } catch (err: any) {
      setError(err.message || '執行報表失敗');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      reportType: 'users',
      schedule: '',
      format: 'csv',
      recipients: '',
      isActive: true,
      filters: {}
    });
  };

  const openEditModal = (report: ScheduledReport) => {
    setEditingReport(report);
    setFormData({
      name: report.name,
      reportType: report.reportType,
      schedule: report.schedule,
      format: report.format,
      recipients: report.recipients.join(', '),
      isActive: report.isActive,
      filters: report.filters || {}
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-100';
      case 'running':
        return 'text-blue-600 bg-blue-100';
      case 'failed':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '-';
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* 標題 */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">排程報表管理</h1>
          <p className="mt-2 text-gray-600">設定和管理自動化報表生成</p>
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

        {/* 操作按鈕 */}
        <div className="mb-6 flex justify-between items-center">
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
          >
            新增排程報表
          </button>
          
          <button
            onClick={loadData}
            className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700"
          >
            重新載入
          </button>
        </div>

        {/* 排程報表列表 */}
        <div className="bg-white rounded-lg shadow mb-8">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">排程報表</h2>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    名稱
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    類型
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    排程
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    狀態
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    最後執行
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    下次執行
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {scheduledReports.map((report) => (
                  <tr key={report.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{report.name}</div>
                      <div className="text-sm text-gray-500">{report.format.toUpperCase()}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {report.reportType}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {report.schedule}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        report.isActive ? 'text-green-800 bg-green-100' : 'text-gray-800 bg-gray-100'
                      }`}>
                        {report.isActive ? '啟用' : '停用'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {report.lastRun ? new Date(report.lastRun).toLocaleString() : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {report.nextRun ? new Date(report.nextRun).toLocaleString() : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleExecuteNow(report.id)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          立即執行
                        </button>
                        <button
                          onClick={() => openEditModal(report)}
                          className="text-indigo-600 hover:text-indigo-900"
                        >
                          編輯
                        </button>
                        <button
                          onClick={() => setSelectedReportId(report.id)}
                          className="text-green-600 hover:text-green-900"
                        >
                          歷史
                        </button>
                        <button
                          onClick={() => handleDeleteReport(report.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          刪除
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 執行歷史 */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">
              執行歷史
              {selectedReportId && (
                <button
                  onClick={() => setSelectedReportId(null)}
                  className="ml-2 text-sm text-blue-600 hover:text-blue-800"
                >
                  (顯示全部)
                </button>
              )}
            </h2>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    報表名稱
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    狀態
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    開始時間
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    結束時間
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    檔案大小
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    錯誤訊息
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {executions
                  .filter(exec => !selectedReportId || exec.scheduledReportId === selectedReportId)
                  .map((execution) => (
                  <tr key={execution.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {scheduledReports.find(r => r.id === execution.scheduledReportId)?.name || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(execution.status)}`}>
                        {execution.status === 'completed' ? '完成' : 
                         execution.status === 'running' ? '執行中' : '失敗'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(execution.startTime).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {execution.endTime ? new Date(execution.endTime).toLocaleString() : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatFileSize(execution.fileSize)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">
                      {execution.errorMessage || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 創建/編輯模態框 */}
        {(showCreateModal || editingReport) && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
              <div className="mt-3">
                <h3 className="text-lg font-medium text-gray-900 mb-4">
                  {editingReport ? '編輯排程報表' : '新增排程報表'}
                </h3>
                
                <form onSubmit={editingReport ? handleUpdateReport : handleCreateReport}>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        報表名稱
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({...formData, name: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        報表類型
                      </label>
                      <select
                        value={formData.reportType}
                        onChange={(e) => setFormData({...formData, reportType: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="users">用戶報表</option>
                        <option value="subscriptions">訂閱報表</option>
                        <option value="activity">活動報表</option>
                        <option value="profiles">檔案報表</option>
                        <option value="system">系統報表</option>
                        <option value="comprehensive">綜合報表</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Cron 排程表達式
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="例如：0 9 * * * (每天上午9點)"
                        value={formData.schedule}
                        onChange={(e) => setFormData({...formData, schedule: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <div className="mt-2 text-xs text-gray-500">
                        <p className="font-medium">常用範例：</p>
                        {cronExamples.slice(0, 3).map((example, index) => (
                          <div key={index} className="flex justify-between">
                            <span>{example.expression}</span>
                            <span>{example.description}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        匯出格式
                      </label>
                      <select
                        value={formData.format}
                        onChange={(e) => setFormData({...formData, format: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="csv">CSV</option>
                        <option value="json">JSON</option>
                        <option value="pdf">PDF</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        收件人郵箱（用逗號分隔）
                      </label>
                      <input
                        type="text"
                        placeholder="admin@example.com, manager@example.com"
                        value={formData.recipients}
                        onChange={(e) => setFormData({...formData, recipients: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="isActive"
                        checked={formData.isActive}
                        onChange={(e) => setFormData({...formData, isActive: e.target.checked})}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <label htmlFor="isActive" className="ml-2 block text-sm text-gray-900">
                        啟用排程
                      </label>
                    </div>
                  </div>

                  <div className="flex justify-end space-x-3 mt-6">
                    <button
                      type="button"
                      onClick={() => {
                        setShowCreateModal(false);
                        setEditingReport(null);
                        resetForm();
                      }}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300"
                    >
                      取消
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                    >
                      {editingReport ? '更新' : '創建'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ScheduledReportsPage;