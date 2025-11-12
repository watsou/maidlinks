import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const RegisterPage: React.FC = () => {
  const [userType, setUserType] = useState<'employer' | 'helper'>('employer');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isPhoneValid, setIsPhoneValid] = useState<boolean | null>(null);
  const { sendVerificationCode, loginWithFacebook, isLoading, error } = useAuth();
  const navigate = useNavigate();

  const validatePhoneNumber = (phone: string): boolean => {
    // 移除所有空格和特殊字符，只保留數字和加號
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
    
    // 檢查國際電話號碼格式：+國家代碼+號碼
    // 國家代碼1-4位，總長度8-15位
    const phoneRegex = /^\+[1-9]\d{6,14}$/;
    
    // 常見國家代碼驗證
    const commonCountryCodes = [
      '+852', '+853', '+886', '+65', '+60', '+62', '+66', '+84', '+63', '+95', '+91', '+880'
    ];
    
    if (!phoneRegex.test(cleanPhone)) {
      return false;
    }
    
    // 檢查是否以常見國家代碼開頭（可選驗證）
    return commonCountryCodes.some(code => cleanPhone.startsWith(code)) || cleanPhone.length >= 10;
  };

  const handlePhoneNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setPhoneNumber(value);
    
    // 即時驗證電話號碼
    if (value.length > 3) {
      const isValid = validatePhoneNumber(value);
      setIsPhoneValid(isValid);
      
      if (errors.phoneNumber && isValid) {
        setErrors(prev => ({ ...prev, phoneNumber: '' }));
      }
    } else {
      setIsPhoneValid(null);
    }
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    if (!phoneNumber) {
      setErrors({ phoneNumber: '請輸入電話號碼' });
      return;
    }

    if (!validatePhoneNumber(phoneNumber)) {
      setErrors({ 
        phoneNumber: '請輸入有效的國際電話號碼（例如：+852 1234 5678、+86 138 0013 8000）' 
      });
      return;
    }

    const success = await sendVerificationCode(phoneNumber);
    if (success) {
      navigate('/verify', { 
        state: { 
          phoneNumber, 
          userType, 
          isLogin: false 
        } 
      });
    }
  };

  const handleFacebookLogin = async () => {
    setErrors({});
    
    try {
      // TODO: 實作 Facebook SDK 整合
      console.log('Facebook login clicked');
      
      // 檢查 Facebook SDK 是否已載入
      if (typeof window !== 'undefined' && (window as any).FB) {
        // 使用真實的 Facebook SDK
        (window as any).FB.login((response: any) => {
          if (response.authResponse) {
            loginWithFacebook(response.authResponse.accessToken).then(success => {
              if (success) {
                navigate('/dashboard');
              }
            });
          } else {
            setErrors({ facebook: 'Facebook 登入已取消' });
          }
        }, { scope: 'email,public_profile' });
      } else {
        // 模擬 Facebook 登入（開發環境）
        const mockAccessToken = 'mock-facebook-access-token';
        const success = await loginWithFacebook(mockAccessToken);
        
        if (success) {
          navigate('/dashboard');
        }
      }
    } catch (err) {
      setErrors({ facebook: 'Facebook 登入發生錯誤，請稍後再試' });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900 font-zh">
            建立新帳戶
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600 font-zh">
            選擇您的身份類型開始註冊
          </p>
        </div>

        {/* 用戶類型選擇 */}
        <div className="space-y-4">
          <div className="flex space-x-4">
            <button
              type="button"
              onClick={() => setUserType('employer')}
              className={`flex-1 py-3 px-4 border rounded-md text-sm font-medium transition-colors duration-200 ${
                userType === 'employer'
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              <div className="text-center">
                <div className="text-lg font-zh">僱主</div>
                <div className="text-xs text-gray-500 font-zh">尋找外傭服務</div>
              </div>
            </button>
            
            <button
              type="button"
              onClick={() => setUserType('helper')}
              className={`flex-1 py-3 px-4 border rounded-md text-sm font-medium transition-colors duration-200 ${
                userType === 'helper'
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              <div className="text-center">
                <div className="text-lg font-zh">外傭</div>
                <div className="text-xs text-gray-500 font-zh">提供家庭服務</div>
              </div>
            </button>
          </div>
        </div>

        {/* 外傭 Facebook 登入選項 */}
        {userType === 'helper' && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={handleFacebookLogin}
              disabled={isLoading}
              className="w-full flex justify-center items-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
            >
              {isLoading ? (
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              ) : (
                <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
              )}
              <span className="font-zh">使用 Facebook 註冊</span>
            </button>

            {errors.facebook && (
              <div className="mt-2 rounded-md bg-error-50 p-3">
                <p className="text-sm text-error-800 font-zh">{errors.facebook}</p>
              </div>
            )}

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-gray-50 text-gray-500 font-zh">或使用電話號碼</span>
              </div>
            </div>
          </div>
        )}

        {/* 電話號碼註冊表單 */}
        <form className="space-y-6" onSubmit={handlePhoneSubmit}>
          <div>
            <label htmlFor="phoneNumber" className="sr-only">
              電話號碼
            </label>
            <div className="relative">
              <input
                id="phoneNumber"
                name="phoneNumber"
                type="tel"
                required
                className={`input pr-10 ${
                  errors.phoneNumber 
                    ? 'input-error' 
                    : isPhoneValid === true 
                      ? 'border-success-300 focus:border-success-500 focus:ring-success-500' 
                      : isPhoneValid === false 
                        ? 'border-warning-300 focus:border-warning-500 focus:ring-warning-500'
                        : ''
                }`}
                placeholder="電話號碼 (例如：+852 1234 5678)"
                value={phoneNumber}
                onChange={handlePhoneNumberChange}
              />
              {isPhoneValid === true && (
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                  <svg className="h-5 w-5 text-success-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              )}
              {isPhoneValid === false && (
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                  <svg className="h-5 w-5 text-warning-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                </div>
              )}
            </div>
            {errors.phoneNumber && (
              <p className="mt-1 text-sm text-error-600 font-zh">{errors.phoneNumber}</p>
            )}
          </div>

          {error && (
            <div className="rounded-md bg-error-50 p-4">
              <p className="text-sm text-error-800 font-zh">{error}</p>
            </div>
          )}

          <div>
            <button
              type="submit"
              disabled={isLoading}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
            >
              {isLoading ? (
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              ) : null}
              <span className="font-zh">
                {isLoading ? '發送中...' : '發送驗證碼'}
              </span>
            </button>
          </div>

          <div className="text-center">
            <p className="text-sm text-gray-600 font-zh">
              已有帳戶？{' '}
              <Link to="/login" className="font-medium text-primary-600 hover:text-primary-500">
                立即登入
              </Link>
            </p>
          </div>
        </form>

        <div className="mt-6">
          <Link
            to="/"
            className="w-full inline-flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 transition-colors duration-200"
          >
            <span className="font-zh">返回首頁</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;