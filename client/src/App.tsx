import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import VerificationPage from './pages/auth/VerificationPage';
import ProfileManagementPage from './pages/ProfileManagementPage';
import SearchPage from './pages/SearchPage';
import HelperDetailPage from './pages/HelperDetailPage';
import { MessagesPage } from './pages/MessagesPage';
import EmployerDashboard from './pages/EmployerDashboard';
import HelperDashboard from './pages/HelperDashboard';
import { SubscriptionPage } from './pages/SubscriptionPage';
import AdminDashboard from './pages/AdminDashboard';
import UserManagementPage from './pages/UserManagementPage';
import ContentModerationPage from './pages/ContentModerationPage';
import CustomerServicePage from './pages/CustomerServicePage';

function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <Router>
        <div className="App min-h-screen bg-gray-50">
          <Routes>
            {/* 公開路由 */}
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/verify" element={<VerificationPage />} />
            
            {/* 受保護的路由 */}
            <Route path="/profile" element={
              <Layout>
                <ProfileManagementPage />
              </Layout>
            } />
            
            <Route path="/search" element={
              <Layout>
                <SearchPage />
              </Layout>
            } />
            
            <Route path="/helper/:helperId" element={
              <Layout>
                <HelperDetailPage />
              </Layout>
            } />
            
            <Route path="/messages" element={
              <Layout>
                <MessagesPage />
              </Layout>
            } />
            
            <Route path="/dashboard/employer" element={
              <Layout>
                <EmployerDashboard />
              </Layout>
            } />
            
            <Route path="/dashboard/helper" element={
              <Layout>
                <HelperDashboard />
              </Layout>
            } />
            
            <Route path="/subscription" element={
              <Layout>
                <SubscriptionPage />
              </Layout>
            } />
            
            {/* 管理員路由 */}
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<UserManagementPage />} />
            <Route path="/admin/content" element={<ContentModerationPage />} />
            <Route path="/admin/customer-service" element={<CustomerServicePage />} />
            
            <Route path="/dashboard" element={
              <Layout>
                <div className="p-4 sm:p-8 text-center">
                  <h1 className="text-xl sm:text-2xl font-bold text-gray-900 font-zh">
                    請選擇用戶類型
                  </h1>
                  <p className="mt-2 text-sm sm:text-base text-gray-600">
                    根據您的用戶類型選擇相應的儀表板
                  </p>
                  <div className="mt-6 flex flex-col sm:flex-row gap-4 justify-center">
                    <a href="/dashboard/employer" className="btn-primary">
                      僱主儀表板
                    </a>
                    <a href="/dashboard/helper" className="btn-secondary">
                      外傭儀表板
                    </a>
                  </div>
                </div>
              </Layout>
            } />
            
            {/* 404 頁面 */}
            <Route path="*" element={
              <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                  <h1 className="text-4xl font-bold text-gray-900">404</h1>
                  <p className="mt-2 text-gray-600">頁面不存在</p>
                </div>
              </div>
            } />
          </Routes>
        </div>
        </Router>
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;