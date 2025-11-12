import React, { useState, useEffect } from 'react';
import { adminService, ContentModerationItem } from '../services/adminService';

interface ModerationFilters {
  type?: 'profile' | 'document' | 'photo' | 'message';
  status?: 'pending' | 'approved' | 'rejected';
}

const ContentModerationPage: React.FC = () => {
  const [items, setItems] = useState<ContentModerationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ModerationFilters>({ status: 'pending' });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedItem, setSelectedItem] = useState<ContentModerationItem | null>(null);
  const [showModerationModal, setShowModerationModal] = useState(false);
  const [moderationReason, setModerationReason] = useState('');

  useEffect(() => {
    loadModerationItems();
  }, [currentPage, filters]);

  const loadModerationItems = async () => {
    try {
      setLoading(true);
      const response = await adminService.getContentModerationList({
        page: currentPage,
        limit: 20,
        ...filters
      });
      
      setItems(response.items);
      setTotalPages(response.totalPages);
      setError(null);
    } catch (err: any) {
      setError(err.message || '載入待審核內容失敗');
    } finally {
      setLoading(false);
    }
  };

  const handleModerate = async (action: 'approve' | 'reject') => {
    if (!selectedItem) return;

    try {
      await adminService.moderateContent(selectedItem.id, action, moderationReason);
      setShowModerationModal(false);
      setSelectedItem(null);
      setModerationReason('');
      await loadModerationItems();
    } catch (err: any) {
      setError(err.message || '審核操作失敗');
    }
  };

  const openModerationModal = (item: ContentModerationItem) => {
    setSelectedItem(item);
    setShowModerationModal(true);
    setModerationReason('');
  };

  const getTypeText = (type: string) => {
    switch (type) {
      case 'profile': return '個人檔案';
      case 'document': return '文件';
      case 'photo': return '照片';
      case 'message': return '訊息';
      default: return type;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <span className="px-2 py-1 text-xs bg-yellow-100 text-yellow-800 rounded-full">待審核</span>;
      case 'approved':
        return <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">已通過</span>;
      case 'rejected':
        return <span className="px-2 py-1 text-xs bg-red-100 text-red-800 rounded-full">已拒絕</span>;
      default:
        return <span className="px-2 py-1 text-xs bg-gray-100 text-gray-800 rounded-full">{status}</span>;
    }
  };

  const renderContentPreview = (item: ContentModerationItem) => {
    switch (item.type) {
      case 'profile':
        return (
          <div className="text-sm">
            <div><strong>姓名:</strong> {item.content.name}</div>
            <div><strong>國籍:</strong> {item.content.nationality}</div>
            <div><strong>經驗:</strong> {item.content.experience}</div>
          </div>
        );
      case 'document':
        return (
          <div className="text-sm">
            <div><strong>文件類型:</strong> {item.content.documentType}</div>
            <div><strong>檔案名稱:</strong> {item.content.fileName}</div>
            <div><strong>OCR 結果:</strong> {item.content.ocrResult}</div>
          </div>
        );
      case 'photo':
        return (
          <div className="text-sm">
            <div><strong>檔案名稱:</strong> {item.content.fileName}</div>
            <div><strong>上傳時間:</strong> {new Date(item.content.uploadedAt).toLocaleString()}</div>
          </div>
        );
      default:
        return <div className="text-sm text-gray-500">無預覽內容</div>;
    }
  };

  if (loading && items.length === 0) {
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
          <h1 className="text-3xl font-bold text-gray-900">內容審核</h1>
          <p className="mt-2 text-gray-600">審核用戶提交的檔案、文件和照片</p>
        </div>

        {/* 錯誤訊息 */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-md p-4">
            <div className="text-red-800">{error}</div>
            <button
              onClick={() => setError(null)}
              className="mt-2 text-red-600 hover:text-red-800 text-sm"
            >
              關閉
            </button>
          </div>
        )}

        {/* 篩選器 */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                內容類型
              </label>
              <select
                value={filters.type || ''}
                onChange={(e) => setFilters(prev => ({ 
                  ...prev, 
                  type: e.target.value as 'profile' | 'document' | 'photo' | 'message' | undefined 
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">全部類型</option>
                <option value="profile">個人檔案</option>
                <option value="document">文件</option>
                <option value="photo">照片</option>
                <option value="message">訊息</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                審核狀態
              </label>
              <select
                value={filters.status || ''}
                onChange={(e) => setFilters(prev => ({ 
                  ...prev, 
                  status: e.target.value as 'pending' | 'approved' | 'rejected' | undefined 
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">全部狀態</option>
                <option value="pending">待審核</option>
                <option value="approved">已通過</option>
                <option value="rejected">已拒絕</option>
              </select>
            </div>
            
            <div className="flex items-end">
              <button
                onClick={() => {
                  setFilters({ status: 'pending' });
                  setCurrentPage(1);
                }}
                className="w-full px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 transition-colors"
              >
                重置篩選
              </button>
            </div>
          </div>
        </div>

        {/* 審核列表 */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    內容資訊
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    用戶
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    類型
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    狀態
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    提交時間
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="max-w-xs">
                        {renderContentPreview(item)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {item.userName}
                      </div>
                      <div className="text-sm text-gray-500">
                        ID: {item.userId}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-900">
                        {getTypeText(item.type)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(item.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(item.submittedAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      {item.status === 'pending' ? (
                        <div className="flex space-x-2">
                          <button
                            onClick={() => openModerationModal(item)}
                            className="text-blue-600 hover:text-blue-900"
                          >
                            審核
                          </button>
                        </div>
                      ) : (
                        <div className="text-gray-500">
                          {item.reviewedAt && `已於 ${new Date(item.reviewedAt).toLocaleDateString()} 審核`}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 分頁 */}
          {totalPages > 1 && (
            <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
              <div className="flex-1 flex justify-between sm:hidden">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                >
                  上一頁
                </button>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                >
                  下一頁
                </button>
              </div>
              <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-gray-700">
                    第 <span className="font-medium">{currentPage}</span> 頁，共{' '}
                    <span className="font-medium">{totalPages}</span> 頁
                  </p>
                </div>
                <div>
                  <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                    {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                      const page = i + 1;
                      return (
                        <button
                          key={page}
                          onClick={() => setCurrentPage(page)}
                          className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                            currentPage === page
                              ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                              : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                          }`}
                        >
                          {page}
                        </button>
                      );
                    })}
                  </nav>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 審核模態框 */}
        {showModerationModal && selectedItem && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">內容審核</h3>
                <button
                  onClick={() => setShowModerationModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-4">
                {/* 內容詳情 */}
                <div>
                  <h4 className="text-md font-medium text-gray-900 mb-2">內容詳情</h4>
                  <div className="bg-gray-50 p-4 rounded-md">
                    <div className="mb-2">
                      <span className="text-sm text-gray-600">類型:</span>
                      <span className="ml-2 font-medium">{getTypeText(selectedItem.type)}</span>
                    </div>
                    <div className="mb-2">
                      <span className="text-sm text-gray-600">用戶:</span>
                      <span className="ml-2 font-medium">{selectedItem.userName}</span>
                    </div>
                    <div className="mb-2">
                      <span className="text-sm text-gray-600">提交時間:</span>
                      <span className="ml-2 font-medium">{new Date(selectedItem.submittedAt).toLocaleString()}</span>
                    </div>
                    <div className="mt-3">
                      {renderContentPreview(selectedItem)}
                    </div>
                  </div>
                </div>

                {/* 審核原因 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    審核備註 (可選)
                  </label>
                  <textarea
                    value={moderationReason}
                    onChange={(e) => setModerationReason(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="請輸入審核原因或備註..."
                  />
                </div>

                {/* 操作按鈕 */}
                <div className="flex space-x-3 pt-4 border-t">
                  <button
                    onClick={() => handleModerate('approve')}
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                  >
                    通過審核
                  </button>
                  <button
                    onClick={() => handleModerate('reject')}
                    className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                  >
                    拒絕審核
                  </button>
                  <button
                    onClick={() => setShowModerationModal(false)}
                    className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
                  >
                    取消
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ContentModerationPage;