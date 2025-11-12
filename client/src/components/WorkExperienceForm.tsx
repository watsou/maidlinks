import React, { useState, useEffect } from 'react';
import { HELPER_SKILLS } from '../types';
import { useNotification } from '../contexts/NotificationContext';

interface JobHistory {
  id?: string;
  employer: string;
  position: string;
  duration: string;
  responsibilities: string[];
  startDate: string;
  endDate?: string;
}

interface WorkExperience {
  yearsOfExperience: number | '';
  skills: string[];
  previousJobs: JobHistory[];
}

interface WorkExperienceFormProps {
  initialData?: WorkExperience;
  onSubmit: (data: WorkExperience) => Promise<void>;
  isLoading?: boolean;
}

const WorkExperienceForm: React.FC<WorkExperienceFormProps> = ({
  initialData,
  onSubmit,
  isLoading = false
}) => {
  const { showSuccess, showError } = useNotification();
  
  const [formData, setFormData] = useState<WorkExperience>({
    yearsOfExperience: '',
    skills: [],
    previousJobs: []
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showJobForm, setShowJobForm] = useState(false);
  const [editingJobIndex, setEditingJobIndex] = useState<number | null>(null);
  const [currentJob, setCurrentJob] = useState<JobHistory>({
    employer: '',
    position: '',
    duration: '',
    responsibilities: [],
    startDate: '',
    endDate: ''
  });

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
    }
  }, [initialData]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.yearsOfExperience) {
      newErrors.yearsOfExperience = '請輸入工作年資';
    } else if (typeof formData.yearsOfExperience === 'number' && formData.yearsOfExperience < 0) {
      newErrors.yearsOfExperience = '工作年資不能為負數';
    }

    if (formData.skills.length === 0) {
      newErrors.skills = '請至少選擇一項技能';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      showError('表單驗證失敗', '請檢查並修正表單中的錯誤');
      return;
    }

    try {
      await onSubmit(formData);
      showSuccess('儲存成功', '您的工作經驗已成功儲存');
    } catch (error) {
      console.error('提交表單時發生錯誤:', error);
      showError('儲存失敗', '儲存工作經驗時發生錯誤，請稍後再試');
    }
  };

  const handleSkillChange = (skill: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      skills: checked
        ? [...prev.skills, skill]
        : prev.skills.filter(s => s !== skill)
    }));
  };

  const getSkillDisplayName = (skill: string): string => {
    const skillNames: Record<string, string> = {
      'cooking': '烹飪',
      'cleaning': '清潔',
      'childcare': '照顧小孩',
      'eldercare': '照顧長者',
      'pet_care': '照顧寵物',
      'gardening': '園藝',
      'laundry': '洗衣',
      'ironing': '熨燙'
    };
    return skillNames[skill] || skill;
  };

  const handleJobSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!currentJob.employer || !currentJob.position || !currentJob.startDate) {
      showError('表單不完整', '請填寫僱主名稱、職位和開始日期');
      return;
    }

    const newJob = {
      ...currentJob,
      id: editingJobIndex !== null ? formData.previousJobs[editingJobIndex].id : Date.now().toString(),
      responsibilities: currentJob.responsibilities.filter(r => r.trim() !== '')
    };

    if (editingJobIndex !== null) {
      const updatedJobs = [...formData.previousJobs];
      updatedJobs[editingJobIndex] = newJob;
      setFormData(prev => ({ ...prev, previousJobs: updatedJobs }));
      showSuccess('更新成功', '工作經驗已成功更新');
    } else {
      setFormData(prev => ({
        ...prev,
        previousJobs: [...prev.previousJobs, newJob]
      }));
      showSuccess('新增成功', '工作經驗已成功新增');
    }

    setCurrentJob({
      employer: '',
      position: '',
      duration: '',
      responsibilities: [],
      startDate: '',
      endDate: ''
    });
    setShowJobForm(false);
    setEditingJobIndex(null);
  };

  const handleEditJob = (index: number) => {
    setCurrentJob(formData.previousJobs[index]);
    setEditingJobIndex(index);
    setShowJobForm(true);
  };

  const handleDeleteJob = (index: number) => {
    setFormData(prev => ({
      ...prev,
      previousJobs: prev.previousJobs.filter((_, i) => i !== index)
    }));
  };

  const addResponsibility = () => {
    setCurrentJob(prev => ({
      ...prev,
      responsibilities: [...prev.responsibilities, '']
    }));
  };

  const updateResponsibility = (index: number, value: string) => {
    setCurrentJob(prev => ({
      ...prev,
      responsibilities: prev.responsibilities.map((r, i) => i === index ? value : r)
    }));
  };

  const removeResponsibility = (index: number) => {
    setCurrentJob(prev => ({
      ...prev,
      responsibilities: prev.responsibilities.filter((_, i) => i !== index)
    }));
  };

  return (
    <div className="card-modern max-w-4xl mx-auto">
      <div className="card-header-modern">
        <h2 className="text-2xl font-bold text-gray-900 font-zh">工作經驗</h2>
        <p className="text-gray-600 mt-1 font-zh">請填寫您的工作經驗和專業技能</p>
      </div>
      <div className="card-body-modern">
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* 工作年資 */}
          <div className="form-group">
            <label htmlFor="yearsOfExperience" className="form-label font-zh">
              總工作年資 *
            </label>
            <input
              type="number"
              id="yearsOfExperience"
              min="0"
              step="0.5"
              value={formData.yearsOfExperience}
              onChange={(e) => setFormData(prev => ({ 
                ...prev, 
                yearsOfExperience: e.target.value ? parseFloat(e.target.value) : '' 
              }))}
              className={errors.yearsOfExperience ? 'input-error-modern' : 'input-modern'}
              placeholder="例如：2.5"
              disabled={isLoading}
            />
            {errors.yearsOfExperience && (
              <p className="form-error">{errors.yearsOfExperience}</p>
            )}
            <p className="form-help font-zh">請輸入您的總工作年資，可以是小數點</p>
          </div>

          {/* 技能選擇 */}
          <div className="form-group">
            <label className="form-label font-zh">
              專業技能 * (可選擇多項)
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 bg-gray-50 rounded-lg">
              {HELPER_SKILLS.map(skill => (
                <label key={skill} className="flex items-center space-x-3 p-2 hover:bg-white rounded-lg transition-colors cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.skills.includes(skill)}
                    onChange={(e) => handleSkillChange(skill, e.target.checked)}
                    className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500 focus:ring-2"
                    disabled={isLoading}
                  />
                  <span className="text-sm text-gray-700 font-zh">
                    {getSkillDisplayName(skill)}
                  </span>
                </label>
              ))}
            </div>
            {errors.skills && (
              <p className="form-error">{errors.skills}</p>
            )}
            <p className="form-help font-zh">請選擇您擅長的專業技能，可以選擇多項</p>
          </div>

          {/* 工作歷史 */}
          <div className="form-group">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 font-zh">工作歷史</h3>
                <p className="text-sm text-gray-600 font-zh">添加您的工作經驗，讓僱主更了解您的背景</p>
              </div>
              <button
                type="button"
                onClick={() => setShowJobForm(true)}
                className="btn-success-modern"
                disabled={isLoading}
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6"/>
                </svg>
                新增工作經驗
              </button>
            </div>

            {/* 現有工作列表 */}
            {formData.previousJobs.length > 0 && (
              <div className="space-y-4 mb-6">
                {formData.previousJobs.map((job, index) => (
                  <div key={job.id || index} className="card-modern">
                    <div className="card-body-modern">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <h4 className="font-semibold text-gray-900 font-zh">{job.position}</h4>
                            <span className="badge-primary-modern">工作經驗</span>
                          </div>
                          <p className="text-gray-700 font-medium font-zh">{job.employer}</p>
                          <p className="text-sm text-gray-500 font-zh">
                            {`${job.startDate} - ${job.endDate || '現在'}`}
                            {job.duration && ` (${job.duration})`}
                          </p>
                          {job.responsibilities.length > 0 && (
                            <div className="mt-3">
                              <p className="text-sm font-medium text-gray-700 mb-2 font-zh">主要職責：</p>
                              <ul className="space-y-1">
                                {job.responsibilities.map((resp, i) => (
                                  <li key={i} className="flex items-start space-x-2 text-sm text-gray-600">
                                    <svg className="w-4 h-4 text-primary-500 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
                                    </svg>
                                    <span className="font-zh">{resp}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                        <div className="flex space-x-2 ml-4">
                          <button
                            type="button"
                            onClick={() => handleEditJob(index)}
                            className="p-2 text-primary-600 hover:text-primary-800 hover:bg-primary-50 rounded-lg transition-colors"
                            disabled={isLoading}
                            title="編輯"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                            </svg>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteJob(index)}
                            className="p-2 text-error-600 hover:text-error-800 hover:bg-error-50 rounded-lg transition-colors"
                            disabled={isLoading}
                            title="刪除"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 新增/編輯工作表單 */}
            {showJobForm && (
              <div className="card-modern bg-gradient-to-r from-primary-50 to-secondary-50">
                <div className="card-header-modern">
                  <h4 className="font-semibold text-gray-900 font-zh">
                    {editingJobIndex !== null ? '編輯工作經驗' : '新增工作經驗'}
                  </h4>
                  <p className="text-sm text-gray-600 font-zh">
                    請詳細填寫工作資訊，這將幫助僱主更好地了解您的經驗
                  </p>
                </div>
                <div className="card-body-modern">
                  <form onSubmit={handleJobSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="form-group">
                        <label className="form-label font-zh">
                          僱主/公司名稱 *
                        </label>
                        <input
                          type="text"
                          value={currentJob.employer}
                          onChange={(e) => setCurrentJob(prev => ({ ...prev, employer: e.target.value }))}
                          className="input-modern"
                          placeholder="請輸入僱主或公司名稱"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label font-zh">
                          職位 *
                        </label>
                        <input
                          type="text"
                          value={currentJob.position}
                          onChange={(e) => setCurrentJob(prev => ({ ...prev, position: e.target.value }))}
                          className="input-modern"
                          placeholder="請輸入職位名稱"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="form-group">
                        <label className="form-label font-zh">
                          開始日期 *
                        </label>
                        <input
                          type="date"
                          value={currentJob.startDate}
                          onChange={(e) => setCurrentJob(prev => ({ ...prev, startDate: e.target.value }))}
                          className="input-modern"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label font-zh">
                          結束日期
                        </label>
                        <input
                          type="date"
                          value={currentJob.endDate}
                          onChange={(e) => setCurrentJob(prev => ({ ...prev, endDate: e.target.value }))}
                          className="input-modern"
                        />
                        <p className="form-help font-zh">如果仍在職，請留空</p>
                      </div>
                      <div className="form-group">
                        <label className="form-label font-zh">
                          工作期間
                        </label>
                        <input
                          type="text"
                          value={currentJob.duration}
                          onChange={(e) => setCurrentJob(prev => ({ ...prev, duration: e.target.value }))}
                          className="input-modern"
                          placeholder="例如：2年3個月"
                        />
                        <p className="form-help font-zh">可選填，例如：2年3個月</p>
                      </div>
                    </div>

                    {/* 職責描述 */}
                    <div className="form-group">
                      <div className="flex justify-between items-center mb-4">
                        <label className="form-label font-zh">
                          主要職責
                        </label>
                        <button
                          type="button"
                          onClick={addResponsibility}
                          className="btn-primary-modern btn-sm"
                        >
                          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6"/>
                          </svg>
                          新增職責
                        </button>
                      </div>
                      <div className="space-y-3">
                        {currentJob.responsibilities.map((resp, index) => (
                          <div key={index} className="flex items-center space-x-3">
                            <div className="flex-1">
                              <input
                                type="text"
                                value={resp}
                                onChange={(e) => updateResponsibility(index, e.target.value)}
                                className="input-modern"
                                placeholder="描述具體的工作職責"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => removeResponsibility(index)}
                              className="p-2 text-error-600 hover:text-error-800 hover:bg-error-50 rounded-lg transition-colors"
                              title="刪除此職責"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                              </svg>
                            </button>
                          </div>
                        ))}
                        {currentJob.responsibilities.length === 0 && (
                          <div className="text-center py-8 text-gray-500">
                            <svg className="w-12 h-12 mx-auto mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                            </svg>
                            <p className="font-zh">點擊「新增職責」來添加工作職責</p>
                          </div>
                        )}
                      </div>
                      <p className="form-help font-zh">詳細描述您在這份工作中的主要職責和成就</p>
                    </div>

                    <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                      <button
                        type="button"
                        onClick={() => {
                          setShowJobForm(false);
                          setEditingJobIndex(null);
                          setCurrentJob({
                            employer: '',
                            position: '',
                            duration: '',
                            responsibilities: [],
                            startDate: '',
                            endDate: ''
                          });
                        }}
                        className="btn-secondary-modern"
                      >
                        取消
                      </button>
                      <button
                        type="submit"
                        className="btn-primary-modern"
                      >
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7"/>
                        </svg>
                        {editingJobIndex !== null ? '更新經驗' : '新增經驗'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>

          {/* 提交按鈕 */}
          <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
            <button
              type="submit"
              disabled={isLoading}
              className={`btn-primary-modern btn-lg ${
                isLoading ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              {isLoading ? (
                <>
                  <div className="loading-spinner w-4 h-4 mr-2"></div>
                  儲存中...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7"/>
                  </svg>
                  儲存工作經驗
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default WorkExperienceForm;