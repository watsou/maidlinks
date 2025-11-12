import React, { ReactNode, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface LayoutProps {
  children: ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navigation = user?.userType === 'employer' ? [
    { name: '儀表板', href: '/dashboard/employer', current: location.pathname === '/dashboard/employer' },
    { name: '搜尋外傭', href: '/search', current: location.pathname === '/search' },
    { name: '訊息', href: '/messages', current: location.pathname === '/messages' },
  ] : [
    { name: '儀表板', href: '/dashboard/helper', current: location.pathname === '/dashboard/helper' },
    { name: '個人檔案', href: '/profile', current: location.pathname === '/profile' },
    { name: '訊息', href: '/messages', current: location.pathname === '/messages' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 現代化導航欄 */}
      <nav className="nav-modern backdrop-blur-sm bg-white/95 sticky top-0 z-40">
        <div className="container-modern">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Link to="/" className="flex items-center space-x-3">
                <div className="w-8 h-8 gradient-primary rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l5.508-2.361a11.026 11.026 0 01.25 3.762 1 1 0 01-.89.89 8.968 8.968 0 00-5.35 2.524 1 1 0 01-1.4 0zM6 18a1 1 0 001-1v-2.065a8.935 8.935 0 00-2-.712V17a1 1 0 001 1z"/>
                  </svg>
                </div>
                <span className="text-lg font-bold text-gradient font-zh">
                  外傭中介平台
                </span>
              </Link>
            </div>
            
            {/* 桌面導航 */}
            <div className="hidden md:flex items-center space-x-2">
              {user && navigation.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`nav-item font-zh ${
                    item.current ? 'nav-item-active' : ''
                  }`}
                >
                  {item.name}
                </Link>
              ))}
            </div>
            
            <div className="flex items-center space-x-3">
              {user && (
                <>
                  <div className="hidden sm:flex items-center space-x-3">
                    <div className="flex items-center space-x-2">
                      <div className="avatar avatar-sm">
                        <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-xs font-semibold">
                          {user.userType === 'employer' ? '僱' : '傭'}
                        </div>
                      </div>
                      <div className="text-sm">
                        <div className="font-medium text-gray-900 font-zh">
                          {user.userType === 'employer' ? '僱主' : '外傭'}
                        </div>
                        <div className="text-gray-500 text-xs">
                          {user.phoneNumber || '用戶'}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={logout}
                      className="btn-secondary-modern btn-sm"
                    >
                      登出
                    </button>
                  </div>
                </>
              )}
              
              {/* 手機選單按鈕 */}
              {user && (
                <button
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  className="md:hidden p-2 rounded-lg text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-colors"
                >
                  <span className="sr-only">開啟主選單</span>
                  {!isMobileMenuOpen ? (
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                  ) : (
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 現代化手機選單 */}
        {user && isMobileMenuOpen && (
          <div className="md:hidden">
            <div className="bg-white border-t border-gray-200 shadow-lg">
              <div className="px-4 py-3 space-y-1">
                {navigation.map((item) => (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`nav-item w-full text-left font-zh ${
                      item.current ? 'nav-item-active' : ''
                    }`}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    {item.name}
                  </Link>
                ))}
                <div className="divider"></div>
                <div className="px-3 py-2">
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="avatar avatar-sm">
                      <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-xs font-semibold">
                        {user.userType === 'employer' ? '僱' : '傭'}
                      </div>
                    </div>
                    <div className="text-sm">
                      <div className="font-medium text-gray-900 font-zh">
                        {user.userType === 'employer' ? '僱主' : '外傭'}
                      </div>
                      <div className="text-gray-500 text-xs">
                        {user.phoneNumber || '用戶'}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      logout();
                      setIsMobileMenuOpen(false);
                    }}
                    className="btn-secondary-modern w-full"
                  >
                    登出
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* 主要內容 */}
      <main className="max-w-7xl mx-auto py-4 sm:py-6 px-4 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
};

export default Layout;