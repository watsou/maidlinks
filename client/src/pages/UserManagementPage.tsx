import React, { useState, useEffect } from 'react';
import { adminService, UserListItem, UserDetail } from '../services/adminService';

interface UserFilters {
  userType?: 'employer' | 'helper';
  verified?: boolean;
  search?: string;
}

const UserManagementPage: React.FC = () => {
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<UserFilters>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showUserDetail, setShowUserDetail] = useState(false);

  useEffect(() => {
    loadUsers();
  }, [currentPage, filters]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const response = await adminService.getUserList({
        page: currentPage,
        limit: 20,
        ...filters
      });
      
      setUsers(response.users);
      setTotalPages(response.totalPages);
      setError(null);
    } catch (err: any) {
      setError(err.message || '載入用戶列表失敗');
    } finally {
      setLoading(false);
    }
  };

  const handleUserClick = async (userId: string) => {
    try {
      const userDetail = await adminService.getUserDetail(userId);
      setSelectedUser(userDetail);
      setShowUserDetail(true);
    } catch (err: any) {
      setError(err.message || '載入用戶詳情失敗');
    }
  };

  const handleStatusUpdate = async (userId: string, action: 'verify' | 'suspend' | 'activate') => {
    try {
      await adminService.updateUserStatus(userId, action);
      await loadUsers(); // 重新載入列表
      if (selectedUser && selectedUser.id === userId) {
        const updatedUser = await adminService.getUserDetail(userId);
        setSelectedUser(updatedUser);
      }
    } catch (err: any) {
      setError(err.message || '更新用戶狀態失敗');
    }
  };

  const handleFilterChange = (newFilters: Partial<UserFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
    setCurrentPage(1);
  };

  const getUserTypeText = (userType: string) => {
    return userType === 'employer' ? '僱主' : '外傭';
  };

  const getStatusBadge = (user: UserListItem) => {
    if (!user.isVerified) {
      return <span className="px-2 py-1 text-xs bg-yellow-100 text-yellow-800 rounded-full">未驗證</span>;
    }
    if (user.subscriptionStatus === 'active') {
      return <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">活躍訂閱</span>;
    }
    return <span className="px-2 py-1 text-xs bg-gray-100 text-gray-800 rounded-full">一般用戶</span>;
  };

  if (loading && users.length === 0) {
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
          <h1 className="text-3xl font-bold text-gray-900">用戶管理</h1>
          <p className="mt-2 text-gray-600">管理平台用戶帳戶和狀態</p>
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
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                搜尋
              </label>
              <input
                type="text"
                placeholder="電話號碼或姓名"
                value={filters.search || ''}
                onChange={(e) => handleFilterChange({ search: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                用戶類型
              </label>
              <select
                value={filters.userType || ''}
                onChange={(e) => handleFilterChange({ 
                  userType: e.target.value as 'employer' | 'helper' | undefined 
                })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">全部</option>
                <option value="employer">僱主</option>
                <option value="helper">外傭</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                驗證狀態
              </label>
              <select
                value={filters.verified === undefined ? '' : filters.verified.toString()}
                onChange={(e) => handleFilterChange({ 
                  verified: e.target.value === '' ? undefined : e.target.value === 'true'
                })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">全部</option>
                <option value="true">已驗證</option>
                <option value="false">未驗證</option>
              </select>
            </div>
            
            <div className="flex items-end">
              <button
                onClick={() => {
                  setFilters({});
                  setCurrentPage(1);
                }}
                className="w-full px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 transition-colors"
              >
                清除篩選
              </button>
            </div>
          </div>
        </div>

        {/* 用戶列表 */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    用戶資訊
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    類型
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    狀態
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    註冊時間
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    最後登入
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {user.helperName || user.phoneNumber}
                        </div>
                        <div className="text-sm text-gray-500">
                          {user.phoneNumber}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-900">
                        {getUserTypeText(user.userType)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(user)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(user.lastLoginAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => handleUserClick(user.id)}
                        className="text-blue-600 hover:text-blue-900 mr-3"
                      >
                        查看詳情
                      </button>
                      {!user.isVerified && (
                        <button
                          onClick={() => handleStatusUpdate(user.id, 'verify')}
                          className="text-green-600 hover:text-green-900"
                        >
                          驗證
                        </button>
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

        {/* 用戶詳情模態框 */}
        {showUserDetail && selectedUser && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">用戶詳細資訊</h3>
                <button
                  onClick={() => setShowUserDetail(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-6">
                {/* 基本資訊 */}
                <div>
                  <h4 className="text-md font-medium text-gray-900 mb-3">基本資訊</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">電話號碼:</span>
                      <span className="ml-2 font-medium">{selectedUser.phoneNumber}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">用戶類型:</span>
                      <span className="ml-2 font-medium">{getUserTypeText(selectedUser.userType)}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">驗證狀態:</span>
                      <span className={`ml-2 font-medium ${selectedUser.isVerified ? 'text-green-600' : 'text-red-600'}`}>
                        {selectedUser.isVerified ? '已驗證' : '未驗證'}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600">註冊時間:</span>
                      <span className="ml-2 font-medium">{new Date(selectedUser.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                {/* 檔案資訊 */}
                {selectedUser.profile && (
                  <div>
                    <h4 className="text-md font-medium text-gray-900 mb-3">檔案資訊</h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      {selectedUser.userType === 'helper' && (
                        <>
                          <div>
                            <span className="text-gray-600">姓名:</span>
                            <span className="ml-2 font-medium">{selectedUser.profile.name || '未填寫'}</span>
                          </div>
                          <div>
                            <span className="text-gray-600">年齡:</span>
                            <span className="ml-2 font-medium">{selectedUser.profile.age || '未填寫'}</span>
                          </div>
                          <div>
                            <span className="text-gray-600">國籍:</span>
                            <span className="ml-2 font-medium">{selectedUser.profile.nationality || '未填寫'}</span>
                          </div>
                          <div>
                            <span className="text-gray-600">工作經驗:</span>
                            <span className="ml-2 font-medium">{selectedUser.profile.yearsOfExperience || 0} 年</span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {/* 訂閱資訊 */}
                {selectedUser.subscription && (
                  <div>
                    <h4 className="text-md font-medium text-gray-900 mb-3">訂閱資訊</h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">方案類型:</span>
                        <span className="ml-2 font-medium">{selectedUser.subscription.planType}</span>
                      </div>
                      <div>
                        <span className="text-gray-600">狀態:</span>
                        <span className={`ml-2 font-medium ${
                          selectedUser.subscription.status === 'active' ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {selectedUser.subscription.status === 'active' ? '活躍' : '已過期'}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-600">開始日期:</span>
                        <span className="ml-2 font-medium">
                          {new Date(selectedUser.subscription.startDate).toLocaleDateString()}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-600">結束日期:</span>
                        <span className="ml-2 font-medium">
                          {new Date(selectedUser.subscription.endDate).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 活動統計 */}
                {selectedUser.activity && (
                  <div>
                    <h4 className="text-md font-medium text-gray-900 mb-3">活動統計</h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">發送訊息:</span>
                        <span className="ml-2 font-medium">{selectedUser.activity.messagesSent}</span>
                      </div>
                      <div>
                        <span className="text-gray-600">接收訊息:</span>
                        <span className="ml-2 font-medium">{selectedUser.activity.messagesReceived}</span>
                      </div>
                      <div>
                        <span className="text-gray-600">搜尋次數:</span>
                        <span className="ml-2 font-medium">{selectedUser.activity.searchesPerformed}</span>
                      </div>
                      <div>
                        <span className="text-gray-600">最後活動:</span>
                        <span className="ml-2 font-medium">
                          {new Date(selectedUser.activity.lastActivity).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 操作按鈕 */}
                <div className="flex space-x-3 pt-4 border-t">
                  {!selectedUser.isVerified && (
                    <button
                      onClick={() => handleStatusUpdate(selectedUser.id, 'verify')}
                      className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                    >
                      驗證用戶
                    </button>
                  )}
                  <button
                    onClick={() => handleStatusUpdate(selectedUser.id, 'suspend')}
                    className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                  >
                    停用帳戶
                  </button>
                  <button
                    onClick={() => handleStatusUpdate(selectedUser.id, 'activate')}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                  >
                    啟用帳戶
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

export default UserManagementPage;