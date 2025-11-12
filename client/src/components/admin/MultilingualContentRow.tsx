import React, { useState } from 'react';

interface MultilingualContent {
  id: string;
  contentKey: string;
  language: string;
  content: string;
  contentType: 'text' | 'html' | 'json';
  category: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface MultilingualContentRowProps {
  content: MultilingualContent;
  isEditing: boolean;
  onEdit: () => void;
  onSave: (updates: Partial<MultilingualContent>) => void;
  onCancel: () => void;
}

const MultilingualContentRow: React.FC<MultilingualContentRowProps> = ({
  content,
  isEditing,
  onEdit,
  onSave,
  onCancel
}) => {
  const [editData, setEditData] = useState({
    content: content.content,
    contentType: content.contentType,
    category: content.category,
    isActive: content.isActive
  });

  const handleSave = () => {
    onSave(editData);
  };

  const handleCancel = () => {
    setEditData({
      content: content.content,
      contentType: content.contentType,
      category: content.category,
      isActive: content.isActive
    });
    onCancel();
  };

  const getLanguageLabel = (lang: string) => {
    const languages: Record<string, string> = {
      'zh-TW': '繁體中文',
      'en': 'English',
      'id': 'Bahasa Indonesia',
      'th': 'ไทย',
      'vi': 'Tiếng Việt',
      'my': 'မြန်မာ'
    };
    return languages[lang] || lang;
  };

  const truncateContent = (text: string, maxLength: number = 50) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  if (isEditing) {
    return (
      <tr className="bg-blue-50">
        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
          {content.contentKey}
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
          {getLanguageLabel(content.language)}
        </td>
        <td className="px-6 py-4">
          <div className="space-y-2">
            <select
              value={editData.contentType}
              onChange={(e) => setEditData(prev => ({ ...prev, contentType: e.target.value as any }))}
              className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
            >
              <option value="text">文字</option>
              <option value="html">HTML</option>
              <option value="json">JSON</option>
            </select>
            
            {editData.contentType === 'json' ? (
              <textarea
                value={editData.content}
                onChange={(e) => setEditData(prev => ({ ...prev, content: e.target.value }))}
                className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                rows={3}
                placeholder="輸入有效的 JSON"
              />
            ) : (
              <textarea
                value={editData.content}
                onChange={(e) => setEditData(prev => ({ ...prev, content: e.target.value }))}
                className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                rows={2}
                placeholder="輸入內容"
              />
            )}
          </div>
        </td>
        <td className="px-6 py-4 whitespace-nowrap">
          <input
            type="text"
            value={editData.category}
            onChange={(e) => setEditData(prev => ({ ...prev, category: e.target.value }))}
            className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
            placeholder="類別"
          />
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
          <div className="flex flex-col space-y-2">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={editData.isActive}
                onChange={(e) => setEditData(prev => ({ ...prev, isActive: e.target.checked }))}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <span className="ml-2 text-sm">啟用</span>
            </label>
            <div className="flex space-x-2">
              <button
                onClick={handleSave}
                className="text-green-600 hover:text-green-900 text-xs"
              >
                儲存
              </button>
              <button
                onClick={handleCancel}
                className="text-gray-600 hover:text-gray-900 text-xs"
              >
                取消
              </button>
            </div>
          </div>
        </td>
      </tr>
    );
  }

  return (
    <tr>
      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
        <div className="flex flex-col">
          <span>{content.contentKey}</span>
          <span className="text-xs text-gray-500">
            {content.contentType.toUpperCase()}
          </span>
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
        <span className="px-2 py-1 bg-gray-100 rounded text-xs">
          {getLanguageLabel(content.language)}
        </span>
      </td>
      <td className="px-6 py-4 text-sm text-gray-900">
        <div className="max-w-xs">
          {content.contentType === 'json' ? (
            <pre className="text-xs bg-gray-100 p-2 rounded overflow-x-auto">
              {truncateContent(content.content, 100)}
            </pre>
          ) : content.contentType === 'html' ? (
            <div className="text-xs">
              <code className="bg-gray-100 px-1 rounded">
                {truncateContent(content.content, 80)}
              </code>
            </div>
          ) : (
            <span title={content.content}>
              {truncateContent(content.content, 60)}
            </span>
          )}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
        <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
          {content.category}
        </span>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
        <div className="flex flex-col space-y-2">
          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
            content.isActive 
              ? 'bg-green-100 text-green-800' 
              : 'bg-red-100 text-red-800'
          }`}>
            {content.isActive ? '啟用' : '停用'}
          </span>
          <button
            onClick={onEdit}
            className="text-indigo-600 hover:text-indigo-900 text-xs"
          >
            編輯
          </button>
        </div>
      </td>
    </tr>
  );
};

export default MultilingualContentRow;