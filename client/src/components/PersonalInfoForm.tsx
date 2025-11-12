import React, { useState, useEffect } from 'react';
import { NATIONALITIES, SUPPORTED_LANGUAGES } from '../types';

interface PersonalInfo {
  name: string;
  age: number | '';
  nationality: string;
  languages: string[];
}

interface PersonalInfoFormProps {
  initialData?: PersonalInfo;
  onSubmit: (data: PersonalInfo) => Promise<void>;
  isLoading?: boolean;
}

const PersonalInfoForm: React.FC<PersonalInfoFormProps> = ({
  initialData,
  onSubmit,
  isLoading = false
}) => {
  const [formData, setFormData] = useState<PersonalInfo>({
    name: '',
    age: '',
    nationality: '',
    languages: []
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
    }
  }, [initialData]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = '請輸入姓名';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = '姓名至少需要2個字符';
    }

    if (!formData.age) {
      newErrors.age = '請輸入年齡';
    } else if (typeof formData.age === 'number' && (formData.age < 18 || formData.age > 65)) {
      newErrors.age = '年齡必須在18-65歲之間';
    }

    if (!formData.nationality) {
      newErrors.nationality = '請選擇國籍';
    }

    if (formData.languages.length === 0) {
      newErrors.languages = '請至少選擇一種語言';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      await onSubmit(formData);
    } catch (error) {
      console.error('提交表單時發生錯誤:', error);
    }
  };

  const handleLanguageChange = (language: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      languages: checked
        ? [...prev.languages, language]
        : prev.languages.filter(lang => lang !== language)
    }));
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

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">個人基本資訊</h2>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 姓名 */}
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
            姓名 *
          </label>
          <input
            type="text"
            id="name"
            value={formData.name}
            onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
            className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.name ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="請輸入您的姓名"
            disabled={isLoading}
          />
          {errors.name && (
            <p className="mt-1 text-sm text-red-600">{errors.name}</p>
          )}
        </div>

        {/* 年齡 */}
        <div>
          <label htmlFor="age" className="block text-sm font-medium text-gray-700 mb-2">
            年齡 *
          </label>
          <input
            type="number"
            id="age"
            min="18"
            max="65"
            value={formData.age}
            onChange={(e) => setFormData(prev => ({ 
              ...prev, 
              age: e.target.value ? parseInt(e.target.value) : '' 
            }))}
            className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.age ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="請輸入您的年齡"
            disabled={isLoading}
          />
          {errors.age && (
            <p className="mt-1 text-sm text-red-600">{errors.age}</p>
          )}
        </div>

        {/* 國籍 */}
        <div>
          <label htmlFor="nationality" className="block text-sm font-medium text-gray-700 mb-2">
            國籍 *
          </label>
          <select
            id="nationality"
            value={formData.nationality}
            onChange={(e) => setFormData(prev => ({ ...prev, nationality: e.target.value }))}
            className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.nationality ? 'border-red-500' : 'border-gray-300'
            }`}
            disabled={isLoading}
          >
            <option value="">請選擇國籍</option>
            {NATIONALITIES.map(nationality => (
              <option key={nationality} value={nationality}>
                {nationality}
              </option>
            ))}
          </select>
          {errors.nationality && (
            <p className="mt-1 text-sm text-red-600">{errors.nationality}</p>
          )}
        </div>

        {/* 語言能力 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            語言能力 * (可選擇多項)
          </label>
          <div className="grid grid-cols-2 gap-3">
            {SUPPORTED_LANGUAGES.map(langCode => (
              <label key={langCode} className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={formData.languages.includes(langCode)}
                  onChange={(e) => handleLanguageChange(langCode, e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  disabled={isLoading}
                />
                <span className="text-sm text-gray-700">
                  {getLanguageDisplayName(langCode)}
                </span>
              </label>
            ))}
          </div>
          {errors.languages && (
            <p className="mt-1 text-sm text-red-600">{errors.languages}</p>
          )}
        </div>

        {/* 提交按鈕 */}
        <div className="flex justify-end space-x-4">
          <button
            type="submit"
            disabled={isLoading}
            className={`px-6 py-2 rounded-md text-white font-medium ${
              isLoading
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500'
            }`}
          >
            {isLoading ? '儲存中...' : '儲存資訊'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default PersonalInfoForm;