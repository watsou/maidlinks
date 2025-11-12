import React from 'react';
import { HelperProfile } from '../types';
import { Link } from 'react-router-dom';
import { ReplyRateDisplay } from './ReplyRateDisplay';

interface HelperCardProps {
  helper: HelperProfile;
  matchScore?: number;
  showMatchScore?: boolean;
  compact?: boolean;
}

const HelperCard: React.FC<HelperCardProps> = ({ 
  helper, 
  matchScore, 
  showMatchScore = false,
  compact = false
}) => {
  const profilePhoto = helper.photos.find(photo => photo.isProfilePhoto) || helper.photos[0];
  const completeness = calculateProfileCompleteness(helper);
  
  if (compact) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
        <div className="p-3 sm:p-4">
          <div className="flex items-center space-x-3">
            {/* 頭像 */}
            <div className="flex-shrink-0">
              {profilePhoto ? (
                <img
                  src={profilePhoto.url}
                  alt={helper.personalInfo.name}
                  className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover border-2 border-gray-200"
                />
              ) : (
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gray-200 flex items-center justify-center">
                  <svg className="w-5 h-5 sm:w-6 sm:h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
              )}
            </div>

            {/* 基本資訊 */}
            <div className="flex-1 min-w-0">
              <h3 className="text-sm sm:text-base font-medium text-gray-900 truncate font-zh">
                {helper.personalInfo.name}
              </h3>
              <div className="mt-1 flex items-center space-x-2 text-xs sm:text-sm text-gray-600">
                <span>{helper.personalInfo.nationality}</span>
                <span>•</span>
                <span>{helper.personalInfo.age} 歲</span>
                <span>•</span>
                <ReplyRateDisplay 
                  replyRate={helper.replyRate} 
                  size="sm" 
                  showLabel={false}
                />
              </div>
            </div>

            {/* 操作按鈕 */}
            <div className="flex-shrink-0">
              <Link
                to={`/helper/${helper.userId}`}
                className="inline-flex items-center px-2 py-1 sm:px-3 sm:py-2 border border-transparent text-xs sm:text-sm font-medium rounded text-primary-600 bg-primary-100 hover:bg-primary-200 transition-colors"
              >
                查看
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
      <div className="p-4 sm:p-6">
        {/* 頭部資訊 */}
        <div className="flex items-start space-x-3 sm:space-x-4">
          {/* 頭像 */}
          <div className="flex-shrink-0">
            {profilePhoto ? (
              <img
                src={profilePhoto.url}
                alt={helper.personalInfo.name}
                className="w-12 h-12 sm:w-16 sm:h-16 rounded-full object-cover border-2 border-gray-200"
              />
            ) : (
              <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-gray-200 flex items-center justify-center">
                <svg className="w-6 h-6 sm:w-8 sm:h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
            )}
          </div>

          {/* 基本資訊 */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
              <h3 className="text-base sm:text-lg font-medium text-gray-900 truncate font-zh">
                {helper.personalInfo.name}
              </h3>
              {showMatchScore && matchScore !== undefined && (
                <div className="flex items-center space-x-1 mt-1 sm:mt-0">
                  <span className="text-xs text-gray-500">匹配度</span>
                  <div className="flex items-center">
                    <div className="w-8 sm:w-12 bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full" 
                        style={{ width: `${matchScore}%` }}
                      ></div>
                    </div>
                    <span className="ml-1 text-xs font-medium text-gray-700">
                      {Math.round(matchScore)}%
                    </span>
                  </div>
                </div>
              )}
            </div>
            
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-gray-600">
              <span>{helper.personalInfo.nationality}</span>
              <span className="hidden sm:inline">•</span>
              <span>{helper.personalInfo.age} 歲</span>
              <span className="hidden sm:inline">•</span>
              <span>{helper.workExperience.yearsOfExperience} 年經驗</span>
            </div>

            {/* 語言能力 */}
            <div className="mt-2 flex flex-wrap gap-1">
              {helper.personalInfo.languages.slice(0, 2).map((language) => (
                <span
                  key={language}
                  className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                >
                  {getLanguageLabel(language)}
                </span>
              ))}
              {helper.personalInfo.languages.length > 2 && (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                  +{helper.personalInfo.languages.length - 2}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 技能標籤 */}
        <div className="mt-3 sm:mt-4">
          <div className="flex flex-wrap gap-1">
            {helper.workExperience.skills.slice(0, 3).map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800"
              >
                {getSkillLabel(skill)}
              </span>
            ))}
            {helper.workExperience.skills.length > 3 && (
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                +{helper.workExperience.skills.length - 3}
              </span>
            )}
          </div>
        </div>

        {/* 統計資訊 */}
        <div className="mt-3 sm:mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm">
          <div className="flex items-center space-x-3 sm:space-x-4">
            {/* 回覆率 */}
            <ReplyRateDisplay 
              replyRate={helper.replyRate} 
              size="sm" 
              showLabel={false}
            />

            {/* 檔案完整度 */}
            <div className="flex items-center space-x-1">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-gray-600 hidden sm:inline">完整度</span>
              <span className="font-medium text-gray-900">{completeness}%</span>
            </div>
          </div>

          {/* 認證狀態 */}
          <div className="flex items-center space-x-1">
            {helper.verificationStatus.identity && (
              <div className="flex items-center space-x-1">
                <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span className="text-xs text-green-600 font-medium">已認證</span>
              </div>
            )}
          </div>
        </div>

        {/* 操作按鈕 */}
        <div className="mt-4 flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
          <Link
            to={`/helper/${helper.userId}`}
            className="flex-1 bg-blue-600 text-white text-center py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors text-sm font-medium"
          >
            查看詳情
          </Link>
          <button className="flex-1 bg-white text-blue-600 border border-blue-600 py-2 px-4 rounded-md hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors text-sm font-medium">
            發送訊息
          </button>
        </div>
      </div>
    </div>
  );
};

// 計算檔案完整度
const calculateProfileCompleteness = (helper: HelperProfile): number => {
  let completedFields = 0;
  let totalFields = 10;

  // 基本資訊檢查
  if (helper.personalInfo.name) completedFields++;
  if (helper.personalInfo.age) completedFields++;
  if (helper.personalInfo.nationality) completedFields++;
  if (helper.personalInfo.languages.length > 0) completedFields++;

  // 工作經驗檢查
  if (helper.workExperience.yearsOfExperience > 0) completedFields++;
  if (helper.workExperience.skills.length > 0) completedFields++;
  if (helper.workExperience.previousJobs.length > 0) completedFields++;

  // 照片和文件檢查
  if (helper.photos.length > 0) completedFields++;
  if (helper.documents.length > 0) completedFields++;

  // 驗證狀態檢查
  const verificationCount = Object.values(helper.verificationStatus).filter(Boolean).length;
  if (verificationCount > 0) completedFields++;

  return Math.round((completedFields / totalFields) * 100);
};

// 技能標籤轉換
const getSkillLabel = (skill: string): string => {
  const skillLabels: Record<string, string> = {
    cooking: '烹飪',
    cleaning: '清潔',
    childcare: '照顧小孩',
    eldercare: '照顧長者',
    pet_care: '照顧寵物',
    gardening: '園藝',
    laundry: '洗衣',
    ironing: '熨衣'
  };
  return skillLabels[skill] || skill;
};

// 語言標籤轉換
const getLanguageLabel = (language: string): string => {
  const languageLabels: Record<string, string> = {
    'zh-TW': '繁體中文',
    'zh-CN': '簡體中文',
    'en': '英文',
    'id': '印尼文',
    'th': '泰文',
    'vi': '越南文',
    'my': '緬甸文',
    'tl': '菲律賓文'
  };
  return languageLabels[language] || language;
};

export default HelperCard;