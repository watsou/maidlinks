import React, { useState } from 'react';
import { useNotification } from '../contexts/NotificationContext';

const DesignSystemDemo: React.FC = () => {
  const { showSuccess, showError, showWarning, showInfo } = useNotification();
  const [inputValue, setInputValue] = useState('');
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);

  const skills = ['烹飪', '清潔', '照顧小孩', '照顧長者', '照顧寵物', '園藝', '洗衣', '熨燙'];

  const handleSkillToggle = (skill: string) => {
    setSelectedSkills(prev => 
      prev.includes(skill) 
        ? prev.filter(s => s !== skill)
        : [...prev, skill]
    );
  };

  return (
    <div className="min-h-screen gradient-hero">
      <div className="container-modern section-padding">
        <div className="text-center mb-12">
          <h1 className="text-hero font-zh mb-4">
            設計系統
            <span className="text-gradient block">組件展示</span>
          </h1>
          <p className="text-subtitle font-zh">
            外傭中介平台的現代化設計系統展示
          </p>
        </div>

        <div className="space-y-12">
          {/* 顏色系統 */}
          <section className="card-modern">
            <div className="card-header-modern">
              <h2 className="text-2xl font-bold text-gray-900 font-zh">顏色系統</h2>
            </div>
            <div className="card-body-modern">
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div className="space-y-2">
                  <h3 className="font-medium text-gray-900 font-zh">主色調</h3>
                  <div className="space-y-1">
                    <div className="w-full h-8 bg-primary-500 rounded flex items-center justify-center text-white text-xs">500</div>
                    <div className="w-full h-6 bg-primary-400 rounded flex items-center justify-center text-white text-xs">400</div>
                    <div className="w-full h-6 bg-primary-600 rounded flex items-center justify-center text-white text-xs">600</div>
                  </div>
                </div>
                <div className="space-y-2">
                  <h3 className="font-medium text-gray-900 font-zh">輔助色</h3>
                  <div className="space-y-1">
                    <div className="w-full h-8 bg-secondary-500 rounded flex items-center justify-center text-white text-xs">500</div>
                    <div className="w-full h-6 bg-secondary-400 rounded flex items-center justify-center text-white text-xs">400</div>
                    <div className="w-full h-6 bg-secondary-600 rounded flex items-center justify-center text-white text-xs">600</div>
                  </div>
                </div>
                <div className="space-y-2">
                  <h3 className="font-medium text-gray-900 font-zh">成功色</h3>
                  <div className="space-y-1">
                    <div className="w-full h-8 bg-success-500 rounded flex items-center justify-center text-white text-xs">500</div>
                    <div className="w-full h-6 bg-success-400 rounded flex items-center justify-center text-white text-xs">400</div>
                    <div className="w-full h-6 bg-success-600 rounded flex items-center justify-center text-white text-xs">600</div>
                  </div>
                </div>
                <div className="space-y-2">
                  <h3 className="font-medium text-gray-900 font-zh">警告色</h3>
                  <div className="space-y-1">
                    <div className="w-full h-8 bg-warning-500 rounded flex items-center justify-center text-white text-xs">500</div>
                    <div className="w-full h-6 bg-warning-400 rounded flex items-center justify-center text-white text-xs">400</div>
                    <div className="w-full h-6 bg-warning-600 rounded flex items-center justify-center text-white text-xs">600</div>
                  </div>
                </div>
                <div className="space-y-2">
                  <h3 className="font-medium text-gray-900 font-zh">錯誤色</h3>
                  <div className="space-y-1">
                    <div className="w-full h-8 bg-error-500 rounded flex items-center justify-center text-white text-xs">500</div>
                    <div className="w-full h-6 bg-error-400 rounded flex items-center justify-center text-white text-xs">400</div>
                    <div className="w-full h-6 bg-error-600 rounded flex items-center justify-center text-white text-xs">600</div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 按鈕系統 */}
          <section className="card-modern">
            <div className="card-header-modern">
              <h2 className="text-2xl font-bold text-gray-900 font-zh">按鈕系統</h2>
            </div>
            <div className="card-body-modern">
              <div className="space-y-6">
                <div>
                  <h3 className="font-medium text-gray-900 mb-3 font-zh">按鈕樣式</h3>
                  <div className="flex flex-wrap gap-3">
                    <button className="btn-primary-modern">主要按鈕</button>
                    <button className="btn-secondary-modern">次要按鈕</button>
                    <button className="btn-success-modern">成功按鈕</button>
                    <button className="btn-warning-modern">警告按鈕</button>
                    <button className="btn-danger-modern">危險按鈕</button>
                  </div>
                </div>
                <div>
                  <h3 className="font-medium text-gray-900 mb-3 font-zh">按鈕尺寸</h3>
                  <div className="flex flex-wrap items-center gap-3">
                    <button className="btn-primary-modern btn-sm">小按鈕</button>
                    <button className="btn-primary-modern">標準按鈕</button>
                    <button className="btn-primary-modern btn-lg">大按鈕</button>
                  </div>
                </div>
                <div>
                  <h3 className="font-medium text-gray-900 mb-3 font-zh">帶圖標的按鈕</h3>
                  <div className="flex flex-wrap gap-3">
                    <button className="btn-primary-modern">
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6"/>
                      </svg>
                      新增
                    </button>
                    <button className="btn-success-modern">
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7"/>
                      </svg>
                      儲存
                    </button>
                    <button className="btn-danger-modern">
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                      </svg>
                      刪除
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 表單組件 */}
          <section className="card-modern">
            <div className="card-header-modern">
              <h2 className="text-2xl font-bold text-gray-900 font-zh">表單組件</h2>
            </div>
            <div className="card-body-modern">
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="form-group">
                    <label className="form-label font-zh">標準輸入框</label>
                    <input
                      type="text"
                      className="input-modern"
                      placeholder="請輸入內容"
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                    />
                    <p className="form-help font-zh">這是幫助文字</p>
                  </div>
                  <div className="form-group">
                    <label className="form-label font-zh">錯誤狀態</label>
                    <input
                      type="text"
                      className="input-error-modern"
                      placeholder="錯誤狀態的輸入框"
                    />
                    <p className="form-error">這是錯誤訊息</p>
                  </div>
                </div>
                
                <div className="form-group">
                  <label className="form-label font-zh">技能選擇 (多選)</label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 bg-gray-50 rounded-lg">
                    {skills.map(skill => (
                      <label key={skill} className="flex items-center space-x-3 p-2 hover:bg-white rounded-lg transition-colors cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedSkills.includes(skill)}
                          onChange={() => handleSkillToggle(skill)}
                          className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500 focus:ring-2"
                        />
                        <span className="text-sm text-gray-700 font-zh">{skill}</span>
                      </label>
                    ))}
                  </div>
                  <p className="form-help font-zh">已選擇: {selectedSkills.join(', ') || '無'}</p>
                </div>
              </div>
            </div>
          </section>

          {/* 徽章系統 */}
          <section className="card-modern">
            <div className="card-header-modern">
              <h2 className="text-2xl font-bold text-gray-900 font-zh">徽章系統</h2>
            </div>
            <div className="card-body-modern">
              <div className="flex flex-wrap gap-3">
                <span className="badge-primary-modern">主要徽章</span>
                <span className="badge-success-modern">成功徽章</span>
                <span className="badge-warning-modern">警告徽章</span>
                <span className="badge-error-modern">錯誤徽章</span>
                <span className="badge-gray-modern">灰色徽章</span>
              </div>
            </div>
          </section>

          {/* 頭像系統 */}
          <section className="card-modern">
            <div className="card-header-modern">
              <h2 className="text-2xl font-bold text-gray-900 font-zh">頭像系統</h2>
            </div>
            <div className="card-body-modern">
              <div className="flex items-center space-x-4">
                <div className="avatar avatar-sm">
                  <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-xs font-semibold">
                    小
                  </div>
                </div>
                <div className="avatar avatar-md">
                  <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-blue-600 rounded-full flex items-center justify-center text-white text-sm font-semibold">
                    中
                  </div>
                </div>
                <div className="avatar avatar-lg">
                  <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-600 rounded-full flex items-center justify-center text-white font-semibold">
                    大
                  </div>
                </div>
                <div className="avatar avatar-xl">
                  <div className="w-24 h-24 bg-gradient-to-r from-yellow-500 to-red-600 rounded-full flex items-center justify-center text-white text-lg font-semibold">
                    特大
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 通知系統 */}
          <section className="card-modern">
            <div className="card-header-modern">
              <h2 className="text-2xl font-bold text-gray-900 font-zh">通知系統</h2>
            </div>
            <div className="card-body-modern">
              <div className="flex flex-wrap gap-3">
                <button 
                  className="btn-success-modern"
                  onClick={() => showSuccess('成功', '這是一個成功通知')}
                >
                  顯示成功通知
                </button>
                <button 
                  className="btn-danger-modern"
                  onClick={() => showError('錯誤', '這是一個錯誤通知')}
                >
                  顯示錯誤通知
                </button>
                <button 
                  className="btn-warning-modern"
                  onClick={() => showWarning('警告', '這是一個警告通知')}
                >
                  顯示警告通知
                </button>
                <button 
                  className="btn-primary-modern"
                  onClick={() => showInfo('資訊', '這是一個資訊通知')}
                >
                  顯示資訊通知
                </button>
              </div>
            </div>
          </section>

          {/* 進度條 */}
          <section className="card-modern">
            <div className="card-header-modern">
              <h2 className="text-2xl font-bold text-gray-900 font-zh">進度條</h2>
            </div>
            <div className="card-body-modern">
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm text-gray-600 mb-1">
                    <span>完成度</span>
                    <span>75%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{width: '75%'}}></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm text-gray-600 mb-1">
                    <span>匹配度</span>
                    <span>90%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill bg-success-600" style={{width: '90%'}}></div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 載入動畫 */}
          <section className="card-modern">
            <div className="card-header-modern">
              <h2 className="text-2xl font-bold text-gray-900 font-zh">載入動畫</h2>
            </div>
            <div className="card-body-modern">
              <div className="flex items-center space-x-6">
                <div className="flex items-center space-x-2">
                  <div className="loading-spinner w-6 h-6"></div>
                  <span className="text-gray-600 font-zh">載入中</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-gray-600 font-zh loading-dots">處理中</span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default DesignSystemDemo;