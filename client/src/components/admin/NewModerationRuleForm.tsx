import React, { useState } from 'react';

interface ModerationRule {
  type: 'sensitive_word' | 'contact_info' | 'spam_pattern';
  pattern: string;
  action: 'block' | 'flag' | 'replace';
  replacement?: string;
  isActive: boolean;
  severity: 'low' | 'medium' | 'high';
}

interface NewModerationRuleFormProps {
  onSubmit: (rule: ModerationRule) => void;
  onCancel: () => void;
}

const NewModerationRuleForm: React.FC<NewModerationRuleFormProps> = ({ onSubmit, onCancel }) => {
  const [formData, setFormData] = useState<ModerationRule>({
    type: 'sensitive_word',
    pattern: '',
    action: 'flag',
    replacement: '',
    isActive: true,
    severity: 'medium'
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.pattern) {
      alert('請輸入規則模式');
      return;
    }

    // Validate regex pattern
    try {
      new RegExp(formData.pattern);
    } catch {
      alert('請輸入有效的正規表達式');
      return;
    }

    // If action is replace, replacement is required
    if (formData.action === 'replace' && !formData.replacement) {
      alert('替換動作需要提供替換文字');
      return;
    }

    onSubmit(formData);
  };

  const handleChange = (field: keyof ModerationRule, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const getTypeDescription = (type: string) => {
    switch (type) {
      case 'sensitive_word':
        return '檢測敏感詞彙或不當內容';
      case 'contact_info':
        return '檢測電話號碼、電子郵件等聯繫方式';
      case 'spam_pattern':
        return '檢測垃圾訊息模式';
      default:
        return '';
    }
  };

  const getActionDescription = (action: string) => {
    switch (action) {
      case 'block':
        return '完全阻擋包含此模式的內容';
      case 'flag':
        return '標記內容供管理員審核';
      case 'replace':
        return '將匹配的內容替換為指定文字';
      default:
        return '';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold mb-4">新增審核規則</h3>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              規則類型 *
            </label>
            <select
              value={formData.type}
              onChange={(e) => handleChange('type', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="sensitive_word">敏感詞</option>
              <option value="contact_info">聯繫方式</option>
              <option value="spam_pattern">垃圾訊息</option>
            </select>
            <p className="text-xs text-gray-500 mt-1">
              {getTypeDescription(formData.type)}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              嚴重程度 *
            </label>
            <select
              value={formData.severity}
              onChange={(e) => handleChange('severity', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="low">低</option>
              <option value="medium">中</option>
              <option value="high">高</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            規則模式（正規表達式）*
          </label>
          <input
            type="text"
            value={formData.pattern}
            onChange={(e) => handleChange('pattern', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="例如: \b\d{8,15}\b (檢測電話號碼)"
            required
          />
          <p className="text-xs text-gray-500 mt-1">
            使用正規表達式定義要檢測的內容模式
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            處理動作 *
          </label>
          <select
            value={formData.action}
            onChange={(e) => handleChange('action', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          >
            <option value="block">阻擋</option>
            <option value="flag">標記</option>
            <option value="replace">替換</option>
          </select>
          <p className="text-xs text-gray-500 mt-1">
            {getActionDescription(formData.action)}
          </p>
        </div>

        {formData.action === 'replace' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              替換文字 *
            </label>
            <input
              type="text"
              value={formData.replacement}
              onChange={(e) => handleChange('replacement', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="例如: [聯繫方式已隱藏]"
              required={formData.action === 'replace'}
            />
          </div>
        )}

        <div className="flex items-center">
          <input
            type="checkbox"
            id="isActive"
            checked={formData.isActive}
            onChange={(e) => handleChange('isActive', e.target.checked)}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label htmlFor="isActive" className="ml-2 block text-sm text-gray-700">
            啟用此規則
          </label>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
          <h4 className="text-sm font-medium text-yellow-800 mb-2">常用規則範例：</h4>
          <div className="text-xs text-yellow-700 space-y-1">
            <div><strong>電話號碼：</strong> <code>{'\\b\\d{8,15}\\b'}</code></div>
            <div><strong>電子郵件：</strong> <code>{'\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Z|a-z]{2,}\\b'}</code></div>
            <div><strong>通訊軟體：</strong> <code>(whatsapp|wechat|line|telegram)</code></div>
            <div><strong>重複字符：</strong> <code>{'(.)\\1{4,}'}</code></div>
          </div>
        </div>

        <div className="flex space-x-3 pt-4">
          <button
            type="submit"
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            建立規則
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

export default NewModerationRuleForm;