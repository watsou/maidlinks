import React, { useState } from 'react';

interface ModerationRule {
  id: string;
  type: 'sensitive_word' | 'contact_info' | 'spam_pattern';
  pattern: string;
  action: 'block' | 'flag' | 'replace';
  replacement?: string;
  isActive: boolean;
  severity: 'low' | 'medium' | 'high';
  createdAt: string;
  updatedAt: string;
}

interface ModerationRuleRowProps {
  rule: ModerationRule;
  isEditing: boolean;
  onEdit: () => void;
  onSave: (updates: Partial<ModerationRule>) => void;
  onCancel: () => void;
  onDelete: () => void;
}

const ModerationRuleRow: React.FC<ModerationRuleRowProps> = ({
  rule,
  isEditing,
  onEdit,
  onSave,
  onCancel,
  onDelete
}) => {
  const [editData, setEditData] = useState({
    type: rule.type,
    pattern: rule.pattern,
    action: rule.action,
    replacement: rule.replacement || '',
    severity: rule.severity,
    isActive: rule.isActive
  });

  const handleSave = () => {
    onSave(editData);
  };

  const handleCancel = () => {
    setEditData({
      type: rule.type,
      pattern: rule.pattern,
      action: rule.action,
      replacement: rule.replacement || '',
      severity: rule.severity,
      isActive: rule.isActive
    });
    onCancel();
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'sensitive_word': return '敏感詞';
      case 'contact_info': return '聯繫方式';
      case 'spam_pattern': return '垃圾訊息';
      default: return type;
    }
  };

  const getActionLabel = (action: string) => {
    switch (action) {
      case 'block': return '阻擋';
      case 'flag': return '標記';
      case 'replace': return '替換';
      default: return action;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (isEditing) {
    return (
      <tr className="bg-blue-50">
        <td className="px-6 py-4 whitespace-nowrap">
          <select
            value={editData.type}
            onChange={(e) => setEditData(prev => ({ ...prev, type: e.target.value as any }))}
            className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
          >
            <option value="sensitive_word">敏感詞</option>
            <option value="contact_info">聯繫方式</option>
            <option value="spam_pattern">垃圾訊息</option>
          </select>
        </td>
        <td className="px-6 py-4">
          <input
            type="text"
            value={editData.pattern}
            onChange={(e) => setEditData(prev => ({ ...prev, pattern: e.target.value }))}
            className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
            placeholder="正規表達式"
          />
        </td>
        <td className="px-6 py-4 whitespace-nowrap">
          <div className="space-y-2">
            <select
              value={editData.action}
              onChange={(e) => setEditData(prev => ({ ...prev, action: e.target.value as any }))}
              className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
            >
              <option value="block">阻擋</option>
              <option value="flag">標記</option>
              <option value="replace">替換</option>
            </select>
            {editData.action === 'replace' && (
              <input
                type="text"
                value={editData.replacement}
                onChange={(e) => setEditData(prev => ({ ...prev, replacement: e.target.value }))}
                className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                placeholder="替換文字"
              />
            )}
          </div>
        </td>
        <td className="px-6 py-4 whitespace-nowrap">
          <select
            value={editData.severity}
            onChange={(e) => setEditData(prev => ({ ...prev, severity: e.target.value as any }))}
            className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
          >
            <option value="low">低</option>
            <option value="medium">中</option>
            <option value="high">高</option>
          </select>
        </td>
        <td className="px-6 py-4 whitespace-nowrap">
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={editData.isActive}
              onChange={(e) => setEditData(prev => ({ ...prev, isActive: e.target.checked }))}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <span className="ml-2 text-sm">啟用</span>
          </label>
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
          <div className="flex space-x-2">
            <button
              onClick={handleSave}
              className="text-green-600 hover:text-green-900"
            >
              儲存
            </button>
            <button
              onClick={handleCancel}
              className="text-gray-600 hover:text-gray-900"
            >
              取消
            </button>
          </div>
        </td>
      </tr>
    );
  }

  return (
    <tr>
      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
        {getTypeLabel(rule.type)}
      </td>
      <td className="px-6 py-4 text-sm text-gray-900">
        <code className="bg-gray-100 px-2 py-1 rounded text-xs">
          {rule.pattern}
        </code>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
        <div>
          <span className="font-medium">{getActionLabel(rule.action)}</span>
          {rule.replacement && (
            <div className="text-xs text-gray-500 mt-1">
              → "{rule.replacement}"
            </div>
          )}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getSeverityColor(rule.severity)}`}>
          {rule.severity}
        </span>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
          rule.isActive 
            ? 'bg-green-100 text-green-800' 
            : 'bg-red-100 text-red-800'
        }`}>
          {rule.isActive ? '啟用' : '停用'}
        </span>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
        <div className="flex space-x-2">
          <button
            onClick={onEdit}
            className="text-indigo-600 hover:text-indigo-900"
          >
            編輯
          </button>
          <button
            onClick={onDelete}
            className="text-red-600 hover:text-red-900"
          >
            刪除
          </button>
        </div>
      </td>
    </tr>
  );
};

export default ModerationRuleRow;