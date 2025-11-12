import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { HelperProfile } from '../types';
import PhotoGallery from '../components/PhotoGallery';
import VerificationBadges from '../components/VerificationBadges';
import ContactHelperModal from '../components/ContactHelperModal';
import { getHelperProfile } from '../services/helperService';

const HelperDetailPage: React.FC = () => {
  const { helperId } = useParams<{ helperId: string }>();
  const navigate = useNavigate();
  const [helper, setHelper] = useState<HelperProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showContactModal, setShowContactModal] = useState(false);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);

  useEffect(() => {
    const loadHelperProfile = async () => {
      if (!helperId) {
        setError('無效的外傭 ID');
        setLoading(false);
        return;
      }

      try {
        const response = await getHelperProfile(helperId);
        if (response.success && response.data) {
          setHelper(response.data);
        } else {
          setError(response.message || '載入外傭資料失敗');
        }
      } catch (err) {
        setError('載入外傭資料時發生錯誤');
        console.error('Load helper profile error:', err);
      } finally {
        setLoading(false);
      }
    };

    loadHelperProfile();
  }, [helperId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">載入中...</p>
        </div>
      </div>
    );
  }

  if (error || !helper) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
            <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 15.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">載入失敗</h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => navigate('/search')}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            返回搜尋
          </button>
        </div>
      </div>
    );
  }

  const profilePhoto = helper.photos.find(photo => photo.isProfilePhoto) || helper.photos[0];
  const completeness = calculateProfileCompleteness(helper);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 返回按鈕 */}
        <div className="mb-6">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            返回
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* 左側：照片和基本資訊 */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              {/* 主要照片 */}
              <div className="aspect-w-3 aspect-h-4">
                {profilePhoto ? (
                  <img
                    src={profilePhoto.url}
                    alt={helper.personalInfo.name}
                    className="w-full h-80 object-cover cursor-pointer"
                    onClick={() => setSelectedPhotoIndex(0)}
                  />
                ) : (
                  <div className="w-full h-80 bg-gray-200 flex items-center justify-center">
                    <svg className="w-20 h-20 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                )}
              </div>

              {/* 照片縮圖 */}
              {helper.photos.length > 1 && (
                <div className="p-4 border-t border-gray-200">
                  <div className="grid grid-cols-4 gap-2">
                    {helper.photos.slice(0, 4).map((photo, index) => (
                      <button
                        key={photo.id}
                        onClick={() => setSelectedPhotoIndex(index)}
                        className="aspect-w-1 aspect-h-1 rounded-md overflow-hidden hover:opacity-75 transition-opacity"
                      >
                        <img
                          src={photo.url}
                          alt={`${helper.personalInfo.name} 照片 ${index + 1}`}
                          className="w-full h-16 object-cover"
                        />
                      </button>
                    ))}
                  </div>
                  {helper.photos.length > 4 && (
                    <button
                      onClick={() => setSelectedPhotoIndex(0)}
                      className="mt-2 text-sm text-blue-600 hover:text-blue-800"
                    >
                      查看全部 {helper.photos.length} 張照片
                    </button>
                  )}
                </div>
              )}

              {/* 基本統計 */}
              <div className="p-4 border-t border-gray-200">
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-gray-900">{Math.round(helper.replyRate)}%</div>
                    <div className="text-sm text-gray-600">回覆率</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-gray-900">{completeness}%</div>
                    <div className="text-sm text-gray-600">檔案完整度</div>
                  </div>
                </div>
              </div>

              {/* 聯繫按鈕 */}
              <div className="p-4 border-t border-gray-200">
                <button
                  onClick={() => setShowContactModal(true)}
                  className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors font-medium"
                >
                  發送訊息
                </button>
              </div>
            </div>
          </div>

          {/* 右側：詳細資訊 */}
          <div className="lg:col-span-2 space-y-6">
            {/* 個人資訊 */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">{helper.personalInfo.name}</h1>
                  <div className="mt-1 flex items-center space-x-4 text-gray-600">
                    <span>{helper.personalInfo.nationality}</span>
                    <span>•</span>
                    <span>{helper.personalInfo.age} 歲</span>
                    <span>•</span>
                    <span>{helper.workExperience.yearsOfExperience} 年經驗</span>
                  </div>
                </div>
                <VerificationBadges verificationStatus={helper.verificationStatus} />
              </div>

              {/* 語言能力 */}
              <div className="mb-4">
                <h3 className="text-sm font-medium text-gray-700 mb-2">語言能力</h3>
                <div className="flex flex-wrap gap-2">
                  {helper.personalInfo.languages.map((language) => (
                    <span
                      key={language}
                      className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800"
                    >
                      {getLanguageLabel(language)}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* 工作技能 */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">工作技能</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {helper.workExperience.skills.map((skill) => (
                  <div
                    key={skill}
                    className="flex items-center space-x-2 p-3 bg-green-50 rounded-lg"
                  >
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-sm font-medium text-green-800">
                      {getSkillLabel(skill)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 工作經驗 */}
            {helper.workExperience.previousJobs.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-lg font-medium text-gray-900 mb-4">工作經驗</h2>
                <div className="space-y-4">
                  {helper.workExperience.previousJobs.map((job) => (
                    <div key={job.id} className="border-l-4 border-blue-200 pl-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-medium text-gray-900">{job.position}</h3>
                          <p className="text-gray-600">{job.employer}</p>
                          <p className="text-sm text-gray-500">{job.duration}</p>
                        </div>
                        <div className="text-sm text-gray-500">
                          {new Date(job.startDate).getFullYear()}
                          {job.endDate && ` - ${new Date(job.endDate).getFullYear()}`}
                        </div>
                      </div>
                      {job.responsibilities.length > 0 && (
                        <div className="mt-2">
                          <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                            {job.responsibilities.map((responsibility, index) => (
                              <li key={index}>{responsibility}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 認證文件 */}
            {helper.documents.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-lg font-medium text-gray-900 mb-4">認證文件</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {helper.documents.map((document) => (
                    <div
                      key={document.id}
                      className="border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-medium text-gray-900">
                            {getDocumentTypeLabel(document.type)}
                          </h3>
                          <p className="text-sm text-gray-600 mt-1">
                            {document.originalName}
                          </p>
                        </div>
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          document.verificationStatus === 'verified'
                            ? 'bg-green-100 text-green-800'
                            : document.verificationStatus === 'rejected'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {getVerificationStatusLabel(document.verificationStatus)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 照片畫廊模態框 */}
        {helper.photos.length > 0 && (
          <PhotoGallery
            photos={helper.photos}
            isOpen={selectedPhotoIndex >= 0}
            initialIndex={selectedPhotoIndex}
            onClose={() => setSelectedPhotoIndex(-1)}
          />
        )}

        {/* 聯繫模態框 */}
        <ContactHelperModal
          helper={helper}
          isOpen={showContactModal}
          onClose={() => setShowContactModal(false)}
        />
      </div>
    </div>
  );
};

// 計算檔案完整度
const calculateProfileCompleteness = (helper: HelperProfile): number => {
  let completedFields = 0;
  let totalFields = 10;

  if (helper.personalInfo.name) completedFields++;
  if (helper.personalInfo.age) completedFields++;
  if (helper.personalInfo.nationality) completedFields++;
  if (helper.personalInfo.languages.length > 0) completedFields++;
  if (helper.workExperience.yearsOfExperience > 0) completedFields++;
  if (helper.workExperience.skills.length > 0) completedFields++;
  if (helper.workExperience.previousJobs.length > 0) completedFields++;
  if (helper.photos.length > 0) completedFields++;
  if (helper.documents.length > 0) completedFields++;

  const verificationCount = Object.values(helper.verificationStatus).filter(Boolean).length;
  if (verificationCount > 0) completedFields++;

  return Math.round((completedFields / totalFields) * 100);
};

// 標籤轉換函數
const getLanguageLabel = (language: string): string => {
  const labels: Record<string, string> = {
    'zh-TW': '繁體中文', 'zh-CN': '簡體中文', 'en': '英文',
    'id': '印尼文', 'th': '泰文', 'vi': '越南文', 'my': '緬甸文', 'tl': '菲律賓文'
  };
  return labels[language] || language;
};

const getSkillLabel = (skill: string): string => {
  const labels: Record<string, string> = {
    cooking: '烹飪', cleaning: '清潔', childcare: '照顧小孩', eldercare: '照顧長者',
    pet_care: '照顧寵物', gardening: '園藝', laundry: '洗衣', ironing: '熨衣'
  };
  return labels[skill] || skill;
};

const getDocumentTypeLabel = (type: string): string => {
  const labels: Record<string, string> = {
    passport: '護照', id_card: '身份證', work_permit: '工作證', certificate: '證書'
  };
  return labels[type] || type;
};

const getVerificationStatusLabel = (status: string): string => {
  const labels: Record<string, string> = {
    verified: '已驗證', rejected: '已拒絕', pending: '待審核'
  };
  return labels[status] || status;
};

export default HelperDetailPage;