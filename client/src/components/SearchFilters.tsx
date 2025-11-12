import React, { useState } from 'react';
import { SearchCriteria, NATIONALITIES, HELPER_SKILLS, SUPPORTED_LANGUAGES } from '../types';

interface SearchFiltersProps {
  criteria: SearchCriteria;
  onFilterChange: (criteria: SearchCriteria) => void;
  onClearFilters: () => void;
  loading: boolean;
}

const SearchFilters: React.FC<SearchFiltersProps> = ({
  criteria,
  onFilterChange,
  onClearFilters,
  loading
}) => {
  const [localCriteria, setLocalCriteria] = useState<SearchCriteria>(criteria);

  const handleInputChange = (field: keyof SearchCriteria, value: any) => {
    const newCriteria = { ...localCriteria, [field]: value };
    setLocalCriteria(newCriteria);
  };

  const handleArrayChange = (field: keyof SearchCriteria, value: string, checked: boolean) => {
    const currentArray = (localCriteria[field] as string[]) || [];
    let newArray: string[];
    
    if (checked) {
      newArray = [...currentArray, value];
    } else {
      newArray = currentArray.filter(item => item !== value);
    }
    
    const newCriteria = { ...localCriteria, [field]: newArray.length > 0 ? newArray : undefined };
    setLocalCriteria(newCriteria);
  };

  const handleAgeRangeChange = (type: 'min' | 'max', value: number) => {
    const currentRange = localCriteria.ageRange || { min: 18, max: 65 };
    const newRange = { ...currentRange, [type]: value };
    const newCriteria = { ...localCriteria, ageRange: newRange };
    setLocalCriteria(newCriteria);
  };

  const handleApplyFilters = () => {
    onFilterChange(localCriteria);
  };

  const handleClear = () => {
    setLocalCriteria({});
    onClearFilters();
  };

  const hasActiveFilters = Object.keys(localCriteria).some(key => {
    const value = localCriteria[key as keyof SearchCriteria];
    return value !== undefined && value !== null && 
           (Array.isArray(value) ? value.length > 0 : true);
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-gray-900 font-zh">篩選條件</h3>
        {hasActiveFilters && (
          <button
            onClick={handleClear}
            className="text-sm text-blue-600 hover:text-blue-800"
            disabled={loading}
          >
            清除全部
          </button>
        )}
      </div>

      {/* 姓名搜尋 */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          姓名
        </label>
        <input
          type="text"
          value={localCriteria.name || ''}
          onChange={(e) => handleInputChange('name', e.target.value || undefined)}
          placeholder="輸入外傭姓名"
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          disabled={loading}
        />
      </div>

      {/* 國籍篩選 */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          國籍
        </label>
        <div className="space-y-2 max-h-40 overflow-y-auto">
          {NATIONALITIES.map((nationality) => (
            <label key={nationality} className="flex items-center">
              <input
                type="checkbox"
                checked={(localCriteria.nationality || []).includes(nationality)}
                onChange={(e) => handleArrayChange('nationality', nationality, e.target.checked)}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                disabled={loading}
              />
              <span className="ml-2 text-sm text-gray-700">{nationality}</span>
            </label>
          ))}
        </div>
      </div>

      {/* 年齡範圍 */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          年齡範圍
        </label>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs text-gray-500 mb-1">最小年齡</label>
            <input
              type="number"
              min="18"
              max="65"
              value={localCriteria.ageRange?.min || 18}
              onChange={(e) => handleAgeRangeChange('min', parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={loading}
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">最大年齡</label>
            <input
              type="number"
              min="18"
              max="65"
              value={localCriteria.ageRange?.max || 65}
              onChange={(e) => handleAgeRangeChange('max', parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={loading}
            />
          </div>
        </div>
      </div>

      {/* 經驗等級 */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          經驗等級
        </label>
        <div className="space-y-2">
          {[
            { value: 'beginner', label: '初級 (0-2年)' },
            { value: 'intermediate', label: '中級 (2-5年)' },
            { value: 'experienced', label: '資深 (5年以上)' }
          ].map((level) => (
            <label key={level.value} className="flex items-center">
              <input
                type="radio"
                name="experienceLevel"
                value={level.value}
                checked={localCriteria.experienceLevel === level.value}
                onChange={(e) => handleInputChange('experienceLevel', e.target.value)}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                disabled={loading}
              />
              <span className="ml-2 text-sm text-gray-700">{level.label}</span>
            </label>
          ))}
          <label className="flex items-center">
            <input
              type="radio"
              name="experienceLevel"
              value=""
              checked={!localCriteria.experienceLevel}
              onChange={() => handleInputChange('experienceLevel', undefined)}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
              disabled={loading}
            />
            <span className="ml-2 text-sm text-gray-700">不限</span>
          </label>
        </div>
      </div>

      {/* 技能篩選 */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          技能
        </label>
        <div className="space-y-2 max-h-40 overflow-y-auto">
          {HELPER_SKILLS.map((skill) => (
            <label key={skill} className="flex items-center">
              <input
                type="checkbox"
                checked={(localCriteria.skills || []).includes(skill)}
                onChange={(e) => handleArrayChange('skills', skill, e.target.checked)}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                disabled={loading}
              />
              <span className="ml-2 text-sm text-gray-700">
                {getSkillLabel(skill)}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* 語言能力 */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          語言能力
        </label>
        <div className="space-y-2 max-h-40 overflow-y-auto">
          {SUPPORTED_LANGUAGES.map((language) => (
            <label key={language} className="flex items-center">
              <input
                type="checkbox"
                checked={(localCriteria.languages || []).includes(language)}
                onChange={(e) => handleArrayChange('languages', language, e.target.checked)}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                disabled={loading}
              />
              <span className="ml-2 text-sm text-gray-700">
                {getLanguageLabel(language)}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* 最低回覆率 */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          最低回覆率 ({localCriteria.minReplyRate || 0}%)
        </label>
        <input
          type="range"
          min="0"
          max="100"
          step="5"
          value={localCriteria.minReplyRate || 0}
          onChange={(e) => handleInputChange('minReplyRate', parseInt(e.target.value) || undefined)}
          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
          disabled={loading}
        />
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </div>
      </div>

      {/* 套用篩選按鈕 */}
      <button
        onClick={handleApplyFilters}
        disabled={loading}
        className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? '搜尋中...' : '套用篩選'}
      </button>
    </div>
  );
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

export default SearchFilters;