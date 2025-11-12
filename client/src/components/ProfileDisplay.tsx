import React, { useState } from 'react';
import { HelperProfile, VerificationStatus } from '../types';

interface ProfileDisplayProps {
  profile: HelperProfile;
  isOwner?: boolean;
  onEdit?: () => void;
}

const ProfileDisplay: React.FC<ProfileDisplayProps> = ({
  profile,
  isOwner = false,
  onEdit
}) => {
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);
  const [showPhotoModal, setShowPhotoModal] = useState(false);

  const calculateCompleteness = (): number => {
    let completedFields = 0;
    let totalFields = 10;

    // 基本資訊檢查
    if (profile.personalInfo.name) completedFields++;
    if (profile.personalInfo.age) completedFields++;
    if (profile.personalInfo.nationality) completedFields++;
    if (profile.personalInfo.languages.length > 0) completedFields++;

    // 工作經驗檢查
    if (profile.workExperience.yearsOfExperience > 0) completedFields++;
    if (profile.workExperience.skills.length > 0) completedFields++;
    if (profile.workExperience.previousJobs.length > 0) completedFields++;

    // 照片和文件檢查
    if (profile.photos.length > 0) completedFields++;
    if (profile.documents.length > 0) completedFields++;

    // 驗證狀態檢查
    const verificationCount = Object.values(profile.verificationStatus).filter(Boolean).length;
    if (verificationCount > 0) completedFields++;

    return Math.round((completedFields / totalFields) * 100);
  };

  const getVerificationBadge = (status: VerificationStatus) => {
    const verifiedCount = Object.values(status).filter(Boolean).length;
    const totalCount = Object.keys(status).length;
    
    if (verifiedCount === totalCount) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
          ✓ 已完全認證
        </span>
      );
    } else if (verifiedCount > 0) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
          ⚠ 部分認證 ({verifiedCount}/{totalCount})
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
          ✗ 未認證
        </span>
      );
    }
  };

  const getLanguageDisplayName = (langCode: string): string => {
    const languageNames: Record<string, string> = {
      'zh-TW': '繁體中文',
      'zh-CN': '簡體中文',
      'en': 'English',
      'id': 'Bahasa Indonesia',
      'th': 'ภาษาไทย',
      'vi': 'Tiếng Việt',
      'my': 'မြန်မာဘာသာ',
      'tl': 'Filipino'
    };
    return languageNames[langCode] || langCode;
  };

  const getSkillDisplayName = (skill: string): string => {
    const skillNames: Record<string, string> = {
      'cooking': '烹飪',
      'cleaning': '清潔',
      'childcare': '照顧小孩',
      'eldercare': '照顧長者',
      'pet_care': '照顧寵物',
      'gardening': '園藝',
      'laundry': '洗衣',
      'ironing': '熨燙'
    };
    return skillNames[skill] || skill;
  };

  const completeness = calculateCompleteness();

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-md">
      {/* 標題和編輯按鈕 */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">
          {profile.personalInfo.name}的檔案
        </h1>
        {isOwner && onEdit && (
          <button
            onClick={onEdit}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            編輯檔案
          </button>
        )}
      </div>

      {/* 檔案完整度和認證狀態 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-gray-700 mb-2">檔案完整度</h3>
          <div className="flex items-center space-x-3">
            <div className="flex-1 bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${completeness}%` }}
              ></div>
            </div>
            <span className="text-sm font-medium text-gray-700">{completeness}%</span>
          </div>
        </div>
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="text-sm font-medium text-gray-700 mb-2">認證狀態</h3>
          {getVerificationBadge(profile.verificationStatus)}
        </div>
      </div>

      {/* 照片輪播 */}
      {profile.photos.length > 0 && (
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">照片</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {profile.photos.slice(0, 8).map((photo, index) => (
              <div
                key={photo.id}
                className="relative aspect-square cursor-pointer group"
                onClick={() => {
                  setSelectedPhotoIndex(index);
                  setShowPhotoModal(true);
                }}
              >
                <img
                  src={photo.url}
                  alt={`照片 ${index + 1}`}
                  className="w-full h-full object-cover rounded-lg group-hover:opacity-90 transition-opacity"
                />
                {photo.isProfilePhoto && (
                  <div className="absolute top-2 left-2 bg-blue-600 text-white text-xs px-2 py-1 rounded">
                    主要照片
                  </div>
                )}
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all rounded-lg flex items-center justify-center">
                  <span className="text-white opacity-0 group-hover:opacity-100 transition-opacity">
                    點擊放大
                  </span>
                </div>
              </div>
            ))}
            {profile.photos.length > 8 && (
              <div className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center">
                <span className="text-gray-500 text-sm">
                  +{profile.photos.length - 8} 張照片
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 基本資訊 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div>
          <h2 className="text-xl font-semibold text-gray-800 mb-4">基本資訊</h2>
          <div className="space-y-3">
            <div>
              <span className="text-sm font-medium text-gray-600">姓名：</span>
              <span className="text-gray-800">{profile.personalInfo.name}</span>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-600">年齡：</span>
              <span className="text-gray-800">{profile.personalInfo.age} 歲</span>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-600">國籍：</span>
              <span className="text-gray-800">{profile.personalInfo.nationality}</span>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-600">語言能力：</span>
              <div className="flex flex-wrap gap-2 mt-1">
                {profile.personalInfo.languages.map(lang => (
                  <span
                    key={lang}
                    className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                  >
                    {getLanguageDisplayName(lang)}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-gray-800 mb-4">工作資訊</h2>
          <div className="space-y-3">
            <div>
              <span className="text-sm font-medium text-gray-600">工作年資：</span>
              <span className="text-gray-800">{profile.workExperience.yearsOfExperience} 年</span>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-600">回覆率：</span>
              <span className="text-gray-800">{Math.round(profile.replyRate * 100)}%</span>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-600">專業技能：</span>
              <div className="flex flex-wrap gap-2 mt-1">
                {profile.workExperience.skills.map(skill => (
                  <span
                    key={skill}
                    className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800"
                  >
                    {getSkillDisplayName(skill)}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 工作經驗 */}
      {profile.workExperience.previousJobs.length > 0 && (
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">工作經驗</h2>
          <div className="space-y-4">
            {profile.workExperience.previousJobs.map((job, index) => (
              <div key={job.id || index} className="border border-gray-200 rounded-lg p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-medium text-gray-800">{job.position}</h3>
                    <p className="text-gray-600">{job.employer}</p>
                  </div>
                  <span className="text-sm text-gray-500">{job.duration}</span>
                </div>
                <p className="text-sm text-gray-500 mb-2">
                  {new Date(job.startDate).toLocaleDateString()} - 
                  {job.endDate ? new Date(job.endDate).toLocaleDateString() : '現在'}
                </p>
                {job.responsibilities.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-1">主要職責：</p>
                    <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                      {job.responsibilities.map((resp, i) => (
                        <li key={i}>{resp}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 認證詳情 */}
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">認證詳情</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className={`w-12 h-12 mx-auto rounded-full flex items-center justify-center mb-2 ${
              profile.verificationStatus.identity ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'
            }`}>
              {profile.verificationStatus.identity ? '✓' : '✗'}
            </div>
            <p className="text-sm text-gray-600">身份認證</p>
          </div>
          <div className="text-center">
            <div className={`w-12 h-12 mx-auto rounded-full flex items-center justify-center mb-2 ${
              profile.verificationStatus.workExperience ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'
            }`}>
              {profile.verificationStatus.workExperience ? '✓' : '✗'}
            </div>
            <p className="text-sm text-gray-600">工作經驗</p>
          </div>
          <div className="text-center">
            <div className={`w-12 h-12 mx-auto rounded-full flex items-center justify-center mb-2 ${
              profile.verificationStatus.references ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'
            }`}>
              {profile.verificationStatus.references ? '✓' : '✗'}
            </div>
            <p className="text-sm text-gray-600">推薦信</p>
          </div>
          <div className="text-center">
            <div className={`w-12 h-12 mx-auto rounded-full flex items-center justify-center mb-2 ${
              profile.verificationStatus.backgroundCheck ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'
            }`}>
              {profile.verificationStatus.backgroundCheck ? '✓' : '✗'}
            </div>
            <p className="text-sm text-gray-600">背景調查</p>
          </div>
        </div>
      </div>

      {/* 照片放大模態框 */}
      {showPhotoModal && profile.photos.length > 0 && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
          <div className="relative max-w-4xl max-h-full p-4">
            <button
              onClick={() => setShowPhotoModal(false)}
              className="absolute top-4 right-4 text-white text-2xl hover:text-gray-300 z-10"
            >
              ✕
            </button>
            <img
              src={profile.photos[selectedPhotoIndex]?.url}
              alt={`照片 ${selectedPhotoIndex + 1}`}
              className="max-w-full max-h-full object-contain"
            />
            {profile.photos.length > 1 && (
              <div className="absolute inset-y-0 left-4 flex items-center">
                <button
                  onClick={() => setSelectedPhotoIndex(prev => 
                    prev > 0 ? prev - 1 : profile.photos.length - 1
                  )}
                  className="text-white text-2xl hover:text-gray-300"
                >
                  ‹
                </button>
              </div>
            )}
            {profile.photos.length > 1 && (
              <div className="absolute inset-y-0 right-4 flex items-center">
                <button
                  onClick={() => setSelectedPhotoIndex(prev => 
                    prev < profile.photos.length - 1 ? prev + 1 : 0
                  )}
                  className="text-white text-2xl hover:text-gray-300"
                >
                  ›
                </button>
              </div>
            )}
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-white text-sm">
              {selectedPhotoIndex + 1} / {profile.photos.length}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileDisplay;