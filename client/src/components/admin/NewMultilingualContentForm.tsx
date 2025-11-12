import React, { useState } from 'react';

interface MultilingualContent {
  contentKey: string;
  language: string;
  content: string;
  contentType: 'text' | 'html' | 'json';
  category: string;
  isActive: boolean;
}

interface NewMultilingualContentFormProps {
  onSubmit: (content: MultilingualContent) => void;
  onCancel: () => void;
}

const NewMultilingualContentForm: React.FC<NewMultilingualContentFormProps> = ({ onSubmit, onCancel }) => {
  const [formData, setFormData] = useState<MultilingualContent>({
    contentKey: '',
    language: 'zh-TW',
    content: '',
    contentType: 'text',
    category: '',
    isActive: true
  });

  const languages = [
    { code: 'zh-TW', name: '繁體中文' },
    { code: 'en', name: 'English' },
    { code: 'id', name: 'Bahasa Indonesia' },
    { code: 'th', name: 'ไทย' },
    { code: 'vi', name: 'Tiếng Việt' },
    { code: 'my', name: 'မြန်မာ' }
  ];

  const categories = [
    'navigation',
    'buttons',
    'forms',
    'errors',
    'messages',
    'notifications',
    'labels',
    'descriptions',
    'help',
    'other'
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.contentKey || !formData.content || !formData.category) {
      alert('請填寫所有必要欄位');
      return;
    }

    // Validate JSON if contentType is json
    if (formData.contentType === 'json') {
      try {
        JSON.parse(formData.content);
      } catch {
        alert('請輸入有效的 JSON 格式');
        return;
      }
    }

    onSubmit(formData);
  };

  const handleChange = (field: keyof MultilingualContent, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const getContentTypeDescription = (type: string) => {
    switch (type) {
      case 'text':
        return '純文字內容';
      case 'html':
        return 'HTML 格式內容';
      case 'json':
        return 'JSON 結構化資料';
      default:
        return '';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold mb-4">新增多語言內容</h3>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              內容鍵值 *
            </label>
            <input
              type="text"
              value={formData.contentKey}
              onChange={(e) => handleChange('contentKey', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="例如: nav.home, button.save"
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              使用點號分隔的鍵值，例如 nav.home 或 form.name
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              語言 *
            </label>
            <select
              value={formData.language}
              onChange={(e) => handleChange('language', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              {languages.map(lang => (
                <option key={lang.code} value={lang.code}>
                  {lang.name} ({lang.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              內容類型 *
            </label>
            <select
              value={formData.contentType}
              onChange={(e) => handleChange('contentType', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="text">文字</option>
              <option value="html">HTML</option>
              <option value="json">JSON</option>
            </select>
            <p className="text-xs text-gray-500 mt-1">
              {getContentTypeDescription(formData.contentType)}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              類別 *
            </label>
            <select
              value={formData.category}
              onChange={(e) => handleChange('category', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">請選擇類別</option>
              {categories.map(category => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            內容 *
          </label>
          {formData.contentType === 'json' ? (
            <textarea
              value={formData.content}
              onChange={(e) => handleChange('content', e.target.value)}
              rows={6}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder='例如: {"title": "標題", "description": "描述"}'
              required
            />
          ) : formData.contentType === 'html' ? (
            <textarea
              value={formData.content}
              onChange={(e) => handleChange('content', e.target.value)}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder='例如: <strong>粗體文字</strong>'
              required
            />
          ) : (
            <input
              type="text"
              value={formData.content}
              onChange={(e) => handleChange('content', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="輸入文字內容"
              required
            />
          )}
        </div>

        <div className="flex items-center">
          <input
            type="checkbox"
            id="isActive"
            checked={formData.isActive}
            onChange={(e) => handleChange('isActive', e.target.checked)}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label htmlFor="isActive" className="ml-2 block text-sm text-gray-700">
            啟用此內容
          </label>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
          <h4 className="text-sm font-medium text-blue-800 mb-2">內容鍵值範例：</h4>
          <div className="text-xs text-blue-700 space-y-1">
            <div><strong>導航：</strong> nav.home, nav.search, nav.profile</div>
            <div><strong>按鈕：</strong> button.save, button.cancel, button.edit</div>
            <div><strong>表單：</strong> form.name, form.age, form.email</div>
            <div><strong>錯誤：</strong> error.required, error.invalid_email</div>
            <div><strong>訊息：</strong> message.success, message.welcome</div>
          </div>
        </div>

        <div className="flex space-x-3 pt-4">
          <button
            type="submit"
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            建立內容
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
          >
            取消
          </button>
        </div>
      </form>
    </div>
  );
};

export default NewMultilingualContentForm;