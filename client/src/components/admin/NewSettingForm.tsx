import React, { useState } from 'react';

interface SystemSetting {
  key: string;
  value: string;
  category: 'website' | 'moderation' | 'multilingual' | 'general';
  description?: string;
  dataType: 'string' | 'number' | 'boolean' | 'json';
  isPublic: boolean;
}

interface NewSettingFormProps {
  onSubmit: (setting: SystemSetting) => void;
  onCancel: () => void;
}

const NewSettingForm: React.FC<NewSettingFormProps> = ({ onSubmit, onCancel }) => {
  const [formData, setFormData] = useState<SystemSetting>({
    key: '',
    value: '',
    category: 'general',
    description: '',
    dataType: 'string',
    isPublic: false
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.key || !formData.value) {
      alert('請填寫必要欄位');
      return;
    }

    // Validate JSON if dataType is json
    if (formData.dataType === 'json') {
      try {
        JSON.parse(formData.value);
      } catch {
        alert('請輸入有效的 JSON 格式');
        return;
      }
    }

    onSubmit(formData);
  };

  const handleChange = (field: keyof SystemSetting, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold mb-4">新增系統設定</h3>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              設定鍵值 *
            </label>
            <input
              type="text"
              value={formData.key}
              onChange={(e) => handleChange('key', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="例如: max_file_size"
              required
            />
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
              <option value="general">一般</option>
              <option value="website">網站</option>
              <option value="moderation">審核</option>
              <option value="multilingual">多語言</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              資料類型 *
            </label>
            <select
              value={formData.dataType}
              onChange={(e) => handleChange('dataType', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="string">字串</option>
              <option value="number">數字</option>
              <option value="boolean">布林值</option>
              <option value="json">JSON</option>
            </select>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="isPublic"
              checked={formData.isPublic}
              onChange={(e) => handleChange('isPublic', e.target.checked)}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="isPublic" className="ml-2 block text-sm text-gray-700">
              公開設定（前端可存取）
            </label>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            設定值 *
          </label>
          {formData.dataType === 'boolean' ? (
            <select
              value={formData.value}
              onChange={(e) => handleChange('value', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">請選擇</option>
              <option value="true">True</option>
              <option value="false">False</option>
            </select>
          ) : formData.dataType === 'json' ? (
            <textarea
              value={formData.value}
              onChange={(e) => handleChange('value', e.target.value)}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder='例如: {"key": "value"}'
              required
            />
          ) : (
            <input
              type={formData.dataType === 'number' ? 'number' : 'text'}
              value={formData.value}
              onChange={(e) => handleChange('value', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="輸入設定值"
              required
            />
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            描述
          </label>
          <textarea
            value={formData.description}
            onChange={(e) => handleChange('description', e.target.value)}
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="設定說明（可選）"
          />
        </div>

        <div className="flex space-x-3 pt-4">
          <button
            type="submit"
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            建立設定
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

export default NewSettingForm;