import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import PersonalInfoForm from '../components/PersonalInfoForm';
import WorkExperienceForm from '../components/WorkExperienceForm';
import ProfileDisplay from '../components/ProfileDisplay';
import { HelperProfile, ApiResponse } from '../types';

type TabType = 'view' | 'personal' | 'experience';

const ProfileManagementPage: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('view');
  const [profile, setProfile] = useState<HelperProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (user?.userType === 'helper') {
      loadProfile();
    } else {
      setLoading(false);
    }
  }, [user]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      const response = await fetch('/api/profiles/helper/personal-info', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const result: ApiResponse<HelperProfile> = await response.json();
      
      if (result.success && result.data) {
        setProfile(result.data);
      } else {
        // 如果沒有檔案，設置為空檔案以便建立
        setProfile(null);
      }
    } catch (error) {
      console.error('載入檔案時發生錯誤:', error);
      setError('載入檔案時發生錯誤');
    } finally {
      setLoading(false);
    }
  };

  const handlePersonalInfoSubmit = async (data: {
    name: string;
    age: number | '';
    nationality: string;
    languages: string[];
  }) => {
    try {
      setSaving(true);
      setError(null);
      
      const token = localStorage.getItem('token');
      
      const response = await fetch('/api/profiles/helper/personal-info', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });

      const result: ApiResponse<HelperProfile> = await response.json();
      
      if (result.success && result.data) {
        setProfile(result.data);
        setSuccess('個人資訊已成功儲存');
        setActiveTab('view');
        
        // 清除成功訊息
        setTimeout(() => setSuccess(null), 3000);
      } else {
        setError(result.error || '儲存個人資訊時發生錯誤');
      }
    } catch (error) {
      console.error('儲存個人資訊時發生錯誤:', error);
      setError('儲存個人資訊時發生錯誤');
    } finally {
      setSaving(false);
    }
  };

  const handleWorkExperienceSubmit = async (data: {
    yearsOfExperience: number | '';
    skills: string[];
    previousJobs: any[];
  }) => {
    try {
      setSaving(true);
      setError(null);
      
      const token = localStorage.getItem('token');
      
      const response = await fetch('/api/profiles/helper/work-experience', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });

      const result: ApiResponse<HelperProfile> = await response.json();
      
      if (result.success && result.data) {
        setProfile(result.data);
        setSuccess('工作經驗已成功儲存');
        setActiveTab('view');
        
        // 清除成功訊息
        setTimeout(() => setSuccess(null), 3000);
      } else {
        setError(result.error || '儲存工作經驗時發生錯誤');
      }
    } catch (error) {
      console.error('儲存工作經驗時發生錯誤:', error);
      setError('儲存工作經驗時發生錯誤');
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">請先登入</h2>
          <p className="text-gray-600">您需要登入才能管理個人檔案</p>
        </div>
      </div>
    );
  }

  if (user.userType !== 'helper') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">權限不足</h2>
          <p className="text-gray-600">只有外傭用戶才能管理個人檔案</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">載入中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto py-8 px-4">
        {/* 標題 */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">個人檔案管理</h1>
          <p className="text-gray-600">管理您的個人資訊、工作經驗和檔案展示</p>
        </div>

        {/* 成功/錯誤訊息 */}
        {success && (
          <div className="mb-6 p-4 bg-green-100 border border-green-400 text-green-700 rounded-md">
            {success}
          </div>
        )}
        
        {error && (
          <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-md">
            {error}
          </div>
        )}

        {/* 標籤導航 */}
        <div className="mb-8">
          <nav className="flex space-x-8">
            <button
              onClick={() => setActiveTab('view')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'view'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              檔案預覽
            </button>
            <button
              onClick={() => setActiveTab('personal')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'personal'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              個人資訊
            </button>
            <button
              onClick={() => setActiveTab('experience')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'experience'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              工作經驗
            </button>
          </nav>
        </div>

        {/* 內容區域 */}
        <div className="bg-white rounded-lg shadow">
          {activeTab === 'view' && (
            <div className="p-6">
              {profile ? (
                <ProfileDisplay
                  profile={profile}
                  isOwner={true}
                  onEdit={() => setActiveTab('personal')}
                />
              ) : (
                <div className="text-center py-12">
                  <div className="mb-4">
                    <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-medium text-gray-800 mb-2">尚未建立個人檔案</h3>
                  <p className="text-gray-600 mb-6">請先填寫個人基本資訊來建立您的檔案</p>
                  <button
                    onClick={() => setActiveTab('personal')}
                    className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    開始建立檔案
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'personal' && (
            <div className="p-6">
              <PersonalInfoForm
                initialData={profile ? {
                  name: profile.personalInfo.name,
                  age: profile.personalInfo.age,
                  nationality: profile.personalInfo.nationality,
                  languages: profile.personalInfo.languages
                } : undefined}
                onSubmit={handlePersonalInfoSubmit}
                isLoading={saving}
              />
            </div>
          )}

          {activeTab === 'experience' && (
            <div className="p-6">
              {profile ? (
                <WorkExperienceForm
                  initialData={{
                    yearsOfExperience: profile.workExperience.yearsOfExperience,
                    skills: profile.workExperience.skills,
                    previousJobs: profile.workExperience.previousJobs.map(job => ({
                      ...job,
                      startDate: job.startDate instanceof Date ? job.startDate.toISOString().split('T')[0] : job.startDate,
                      endDate: job.endDate ? (job.endDate instanceof Date ? job.endDate.toISOString().split('T')[0] : job.endDate) : undefined
                    }))
                  }}
                  onSubmit={handleWorkExperienceSubmit}
                  isLoading={saving}
                />
              ) : (
                <div className="text-center py-12">
                  <h3 className="text-lg font-medium text-gray-800 mb-2">請先完成個人基本資訊</h3>
                  <p className="text-gray-600 mb-6">您需要先填寫個人基本資訊才能編輯工作經驗</p>
                  <button
                    onClick={() => setActiveTab('personal')}
                    className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    填寫個人資訊
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfileManagementPage;