import React, { useState, useEffect } from 'react';
import { systemSettingsService } from '../services/systemSettingsService';
import SettingItem from '../components/admin/SettingItem';
import NewSettingForm from '../components/admin/NewSettingForm';
import ModerationRuleRow from '../components/admin/ModerationRuleRow';
import NewModerationRuleForm from '../components/admin/NewModerationRuleForm';
import MultilingualContentRow from '../components/admin/MultilingualContentRow';
import NewMultilingualContentForm from '../components/admin/NewMultilingualContentForm';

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

const SystemSettingsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'settings' | 'moderation' | 'multilingual'>('settings');
  const [settings, setSettings] = useState<SystemSetting[]>([]);
  const [moderationRules, setModerationRules] = useState<ModerationRule[]>([]);
  const [multilingualContent, setMultilingualContent] = useState<MultilingualContent[]>([]);
  const [contentKeys, setContentKeys] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [editingSetting, setEditingSetting] = useState<SystemSetting | null>(null);
  const [editingRule, setEditingRule] = useState<ModerationRule | null>(null);
  const [editingContent, setEditingContent] = useState<MultilingualContent | null>(null);
  const [showNewSettingForm, setShowNewSettingForm] = useState(false);
  const [showNewRuleForm, setShowNewRuleForm] = useState(false);
  const [showNewContentForm, setShowNewContentForm] = useState(false);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      switch (activeTab) {
        case 'settings':
          await loadSettings();
          break;
        case 'moderation':
          await loadModerationRules();
          break;
        case 'multilingual':
          await loadMultilingualContent();
          break;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const loadSettings = async () => {
    const response = await systemSettingsService.getAllSettings();
    setSettings(response.data);
  };

  const loadModerationRules = async () => {
    const response = await systemSettingsService.getAllModerationRules();
    setModerationRules(response.data);
  };

  const loadMultilingualContent = async () => {
    const [keysResponse, contentResponse] = await Promise.all([
      systemSettingsService.getAllContentKeys(),
      systemSettingsService.getMultilingualContent()
    ]);
    setContentKeys(keysResponse.data);
    setMultilingualContent(contentResponse.data);
  };

  const handleUpdateSetting = async (key: string, value: string) => {
    try {
      await systemSettingsService.updateSetting(key, value);
      await loadSettings();
      setEditingSetting(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update setting');
    }
  };

  const handleCreateSetting = async (setting: Omit<SystemSetting, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      await systemSettingsService.createSetting(setting);
      await loadSettings();
      setShowNewSettingForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create setting');
    }
  };

  const handleCreateModerationRule = async (rule: Omit<ModerationRule, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      await systemSettingsService.createModerationRule(rule);
      await loadModerationRules();
      setShowNewRuleForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create moderation rule');
    }
  };

  const handleUpdateModerationRule = async (id: string, updates: Partial<ModerationRule>) => {
    try {
      await systemSettingsService.updateModerationRule(id, updates);
      await loadModerationRules();
      setEditingRule(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update moderation rule');
    }
  };

  const handleDeleteModerationRule = async (id: string) => {
    if (!confirm('確定要刪除此審核規則嗎？')) return;
    
    try {
      await systemSettingsService.deleteModerationRule(id);
      await loadModerationRules();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete moderation rule');
    }
  };

  const handleCreateMultilingualContent = async (content: Omit<MultilingualContent, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      await systemSettingsService.createMultilingualContent(content);
      await loadMultilingualContent();
      setShowNewContentForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create multilingual content');
    }
  };

  const handleUpdateMultilingualContent = async (id: string, updates: Partial<MultilingualContent>) => {
    try {
      await systemSettingsService.updateMultilingualContent(id, updates);
      await loadMultilingualContent();
      setEditingContent(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update multilingual content');
    }
  };

  const renderSettingsTab = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">系統設定</h3>
        <button
          onClick={() => setShowNewSettingForm(true)}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
        >
          新增設定
        </button>
      </div>

      {showNewSettingForm && (
        <NewSettingForm
          onSubmit={handleCreateSetting}
          onCancel={() => setShowNewSettingForm(false)}
        />
      )}

      <div className="grid gap-4">
        {['website', 'moderation', 'multilingual', 'general'].map(category => (
          <div key={category} className="bg-white rounded-lg shadow p-6">
            <h4 className="text-md font-semibold mb-4 capitalize">{category}</h4>
            <div className="space-y-3">
              {settings
                .filter(setting => setting.category === category)
                .map(setting => (
                  <SettingItem
                    key={setting.id}
                    setting={setting}
                    isEditing={editingSetting?.id === setting.id}
                    onEdit={() => setEditingSetting(setting)}
                    onSave={(value) => handleUpdateSetting(setting.key, value)}
                    onCancel={() => setEditingSetting(null)}
                  />
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderModerationTab = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">內容審核規則</h3>
        <button
          onClick={() => setShowNewRuleForm(true)}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
        >
          新增規則
        </button>
      </div>

      {showNewRuleForm && (
        <NewModerationRuleForm
          onSubmit={handleCreateModerationRule}
          onCancel={() => setShowNewRuleForm(false)}
        />
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                類型
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                規則
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                動作
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                嚴重程度
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                狀態
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                操作
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {moderationRules.map(rule => (
              <ModerationRuleRow
                key={rule.id}
                rule={rule}
                isEditing={editingRule?.id === rule.id}
                onEdit={() => setEditingRule(rule)}
                onSave={(updates) => handleUpdateModerationRule(rule.id, updates)}
                onCancel={() => setEditingRule(null)}
                onDelete={() => handleDeleteModerationRule(rule.id)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderMultilingualTab = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">多語言內容管理</h3>
        <button
          onClick={() => setShowNewContentForm(true)}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
        >
          新增內容
        </button>
      </div>

      {showNewContentForm && (
        <NewMultilingualContentForm
          onSubmit={handleCreateMultilingualContent}
          onCancel={() => setShowNewContentForm(false)}
        />
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                內容鍵值
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                語言
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                內容
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                類別
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                操作
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {multilingualContent.map(content => (
              <MultilingualContentRow
                key={content.id}
                content={content}
                isEditing={editingContent?.id === content.id}
                onEdit={() => setEditingContent(content)}
                onSave={(updates) => handleUpdateMultilingualContent(content.id, updates)}
                onCancel={() => setEditingContent(null)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">系統設定管理</h1>
        <p className="mt-2 text-gray-600">管理網站參數、內容審核規則和多語言內容</p>
      </div>

      {error && (
        <div className="mb-6 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {/* Tab Navigation */}
      <div className="mb-6">
        <nav className="flex space-x-8">
          {[
            { key: 'settings', label: '系統設定' },
            { key: 'moderation', label: '審核規則' },
            { key: 'multilingual', label: '多語言內容' }
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.key
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'settings' && renderSettingsTab()}
      {activeTab === 'moderation' && renderModerationTab()}
      {activeTab === 'multilingual' && renderMultilingualTab()}
    </div>
  );
};

// Component implementations would continue here...
// For brevity, I'll create separate component files

export default SystemSettingsPage;