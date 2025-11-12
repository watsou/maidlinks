import React, { useState } from 'react';

interface SystemSetting {
  id: string;
  key: string;
  value: string;
  category: 'website' | 'moderation' | 'multilingual' | 'general';
  description?: string;
  dataType: 'string' | 'number' | 'boolean' | 'json';
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

interface SettingItemProps {
  setting: SystemSetting;
  isEditing: boolean;
  onEdit: () => void;
  onSave: (value: string) => void;
  onCancel: () => void;
}

const SettingItem: React.FC<SettingItemProps> = ({
  setting,
  isEditing,
  onEdit,
  onSave,
  onCancel
}) => {
  const [editValue, setEditValue] = useState(setting.value);

  const handleSave = () => {
    onSave(editValue);
  };

  const handleCancel = () => {
    setEditValue(setting.value);
    onCancel();
  };

  const renderValueInput = () => {
    switch (setting.dataType) {
      case 'boolean':
        return (
          <select
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="true">True</option>
            <option value="false">False</option>
          </select>
        );
      case 'number':
        return (
          <input
            type="number"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        );
      case 'json':
        return (
          <textarea
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter valid JSON"
          />
        );
      default:
        return (
          <input
            type="text"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        );
    }
  };

  const renderDisplayValue = () => {
    switch (setting.dataType) {
      case 'boolean':
        return (
          <span className={`px-2 py-1 rounded text-sm ${
            setting.value === 'true' 
              ? 'bg-green-100 text-green-800' 
              : 'bg-red-100 text-red-800'
          }`}>
            {setting.value === 'true' ? 'Enabled' : 'Disabled'}
          </span>
        );
      case 'json':
        try {
          const parsed = JSON.parse(setting.value);
          return (
            <pre className="text-sm bg-gray-100 p-2 rounded overflow-x-auto">
              {JSON.stringify(parsed, null, 2)}
            </pre>
          );
        } catch {
          return <span className="text-red-500">Invalid JSON</span>;
        }
      default:
        return <span className="text-gray-900">{setting.value}</span>;
    }
  };

  return (
    <div className="flex items-start justify-between py-3 border-b border-gray-200 last:border-b-0">
      <div className="flex-1 min-w-0">
        <div className="flex items-center space-x-3">
          <h4 className="text-sm font-medium text-gray-900">{setting.key}</h4>
          {setting.isPublic && (
            <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">
              Public
            </span>
          )}
          <span className="px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded">
            {setting.dataType}
          </span>
        </div>
        
        {setting.description && (
          <p className="mt-1 text-sm text-gray-500">{setting.description}</p>
        )}
        
        <div className="mt-2">
          {isEditing ? (
            <div className="space-y-3">
              {renderValueInput()}
              <div className="flex space-x-2">
                <button
                  onClick={handleSave}
                  className="px-3 py-1 bg-green-500 text-white text-sm rounded hover:bg-green-600"
                >
                  儲存
                </button>
                <button
                  onClick={handleCancel}
                  className="px-3 py-1 bg-gray-500 text-white text-sm rounded hover:bg-gray-600"
                >
                  取消
                </button>
              </div>
            </div>
          ) : (
            renderDisplayValue()
          )}
        </div>
      </div>
      
      {!isEditing && (
        <button
          onClick={onEdit}
          className="ml-4 px-3 py-1 bg-blue-500 text-white text-sm rounded hover:bg-blue-600"
        >
          編輯
        </button>
      )}
    </div>
  );
};

export default SettingItem;