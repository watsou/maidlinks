import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const HomePage: React.FC = () => {
  const { user } = useAuth();

  if (user) {
    // 已登入用戶重定向到對應的儀表板
    const dashboardPath = user.userType === 'employer' ? '/dashboard/employer' : '/dashboard/helper';
    window.location.href = dashboardPath;
    return null;
  }

  return (
    <div className="min-h-screen gradient-hero">
      {/* 現代化導航欄 */}
      <nav className="nav-modern backdrop-blur-sm bg-white/90 sticky top-0 z-40">
        <div className="container-modern">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 gradient-primary rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l5.508-2.361a11.026 11.026 0 01.25 3.762 1 1 0 01-.89.89 8.968 8.968 0 00-5.35 2.524 1 1 0 01-1.4 0zM6 18a1 1 0 001-1v-2.065a8.935 8.935 0 00-2-.712V17a1 1 0 001 1z"/>
                  </svg>
                </div>
                <h1 className="text-xl font-bold text-gradient font-zh">
                  外傭中介平台
                </h1>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Link to="/login" className="btn-secondary-modern">
                登入
              </Link>
              <Link to="/register" className="btn-primary-modern">
                開始使用
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="section-padding">
        <div className="container-modern">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="fade-in">
              <div className="space-y-6">
                <div className="inline-flex items-center px-4 py-2 bg-white/80 backdrop-blur-sm rounded-full text-sm font-medium text-primary-700 border border-primary-200">
                  <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                  </svg>
                  安全可靠的中介平台
                </div>
                
                <h1 className="text-hero font-zh">
                  找到最適合的
                  <span className="text-gradient block">外傭服務</span>
                </h1>
                
                <p className="text-subtitle font-zh">
                  無需密碼，使用 WhatsApp 驗證碼快速登入。僱主可以輕鬆搜尋合適的外傭，外傭可以展示專業技能和經驗。智能匹配，安全可靠。
                </p>
                
                <div className="flex flex-col sm:flex-row gap-4">
                  <Link to="/register" className="btn-primary-modern btn-lg">
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6"/>
                    </svg>
                    立即開始
                  </Link>
                  <Link to="/login" className="btn-secondary-modern btn-lg">
                    已有帳戶？登入
                  </Link>
                </div>
                
                <div className="flex items-center space-x-6 text-sm text-gray-600">
                  <div className="flex items-center">
                    <svg className="w-5 h-5 text-success-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                    </svg>
                    免費註冊
                  </div>
                  <div className="flex items-center">
                    <svg className="w-5 h-5 text-success-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                    </svg>
                    身份驗證
                  </div>
                  <div className="flex items-center">
                    <svg className="w-5 h-5 text-success-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                    </svg>
                    安全通訊
                  </div>
                </div>
              </div>
            </div>
            
            <div className="slide-up">
              <div className="relative">
                <div className="absolute inset-0 gradient-primary rounded-3xl transform rotate-6"></div>
                <div className="relative bg-white rounded-3xl p-8 shadow-2xl">
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-gray-900 font-zh">快速配對</h3>
                      <div className="badge-success-modern">已驗證</div>
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-center space-x-3">
                        <div className="avatar avatar-md">
                          <div className="w-12 h-12 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-white font-semibold">
                            李
                          </div>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">李小姐</p>
                          <p className="text-sm text-gray-500">5年經驗 • 菲律賓</p>
                        </div>
                        <div className="ml-auto">
                          <div className="text-right">
                            <div className="text-sm font-medium text-success-600">98% 匹配</div>
                            <div className="text-xs text-gray-500">回覆率 95%</div>
                          </div>
                        </div>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{width: '98%'}}></div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <span className="badge-primary-modern">烹飪</span>
                        <span className="badge-primary-modern">清潔</span>
                        <span className="badge-primary-modern">照顧長者</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 功能特色 */}
      <section className="section-padding bg-white">
        <div className="container-modern">
          <div className="text-center mb-16">
            <div className="inline-flex items-center px-4 py-2 bg-primary-50 rounded-full text-sm font-medium text-primary-700 mb-4">
              平台特色
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4 font-zh">
              更安全、更便利的中介服務
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto font-zh">
              採用最新技術，提供全方位的外傭中介服務，讓僱主和外傭都能找到最適合的配對
            </p>
          </div>

          <div className="grid-modern grid-cols-responsive">
            <div className="card-modern scale-in">
              <div className="card-body-modern">
                <div className="w-12 h-12 gradient-primary rounded-xl flex items-center justify-center mb-4">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2 font-zh">無密碼登入</h3>
                <p className="text-gray-600 font-zh">
                  使用 WhatsApp 驗證碼登入，無需記住複雜密碼，更安全便利。支援多重身份驗證，保護帳戶安全。
                </p>
              </div>
            </div>

            <div className="card-modern scale-in">
              <div className="card-body-modern">
                <div className="w-12 h-12 gradient-secondary rounded-xl flex items-center justify-center mb-4">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2 font-zh">智能搜尋</h3>
                <p className="text-gray-600 font-zh">
                  多重篩選條件，智能匹配算法，快速找到最適合的外傭。根據技能、經驗、語言能力進行精準配對。
                </p>
              </div>
            </div>

            <div className="card-modern scale-in">
              <div className="card-body-modern">
                <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl flex items-center justify-center mb-4">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2 font-zh">身份驗證</h3>
                <p className="text-gray-600 font-zh">
                  OCR 自動識別證件，確保所有用戶身份真實可靠。多層次驗證機制，建立信任的服務環境。
                </p>
              </div>
            </div>

            <div className="card-modern scale-in">
              <div className="card-body-modern">
                <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center mb-4">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2 font-zh">即時通訊</h3>
                <p className="text-gray-600 font-zh">
                  平台內安全通訊，保護雙方隱私，提高溝通效率。支援文字、圖片、文件傳送，溝通無障礙。
                </p>
              </div>
            </div>

            <div className="card-modern scale-in">
              <div className="card-body-modern">
                <div className="w-12 h-12 bg-gradient-to-r from-pink-500 to-rose-600 rounded-xl flex items-center justify-center mb-4">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/>
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2 font-zh">貼心服務</h3>
                <p className="text-gray-600 font-zh">
                  24/7 客戶支援，專業團隊協助解決問題。提供完整的服務流程指導，讓您使用無憂。
                </p>
              </div>
            </div>

            <div className="card-modern scale-in">
              <div className="card-body-modern">
                <div className="w-12 h-12 bg-gradient-to-r from-yellow-500 to-orange-600 rounded-xl flex items-center justify-center mb-4">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z"/>
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2 font-zh">快速配對</h3>
                <p className="text-gray-600 font-zh">
                  先進的匹配算法，根據需求和偏好快速找到合適人選。平均配對時間縮短 70%，效率更高。
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="section-padding gradient-primary">
        <div className="container-modern text-center">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4 font-zh">
              準備開始了嗎？
            </h2>
            <p className="text-xl text-white/90 mb-8 font-zh">
              加入我們的平台，體驗最專業的外傭中介服務
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/register" className="btn-secondary-modern btn-lg bg-white text-primary-700 hover:bg-gray-50">
                免費註冊
              </Link>
              <Link to="/login" className="btn-lg border-2 border-white text-white hover:bg-white hover:text-primary-700 transition-all duration-200 px-6 py-3 rounded-lg font-medium">
                立即登入
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;