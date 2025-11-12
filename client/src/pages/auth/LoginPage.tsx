import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const LoginPage: React.FC = () => {
    const [phoneNumber, setPhoneNumber] = useState('');
    const [errors, setErrors] = useState<{ [key: string]: string }>({});
    const [isPhoneValid, setIsPhoneValid] = useState<boolean | null>(null);
    const [rememberDevice, setRememberDevice] = useState(false);
    const { sendVerificationCode, isLoading, error } = useAuth();
    const navigate = useNavigate();

    // 載入記住的電話號碼
    useEffect(() => {
        const rememberedPhone = localStorage.getItem('lastPhoneNumber');
        const shouldRemember = localStorage.getItem('rememberDevice') === 'true';
        
        if (rememberedPhone && shouldRemember) {
            setPhoneNumber(rememberedPhone);
            setRememberDevice(true);
            
            // 驗證記住的電話號碼
            if (rememberedPhone.length > 3) {
                setIsPhoneValid(validatePhoneNumber(rememberedPhone));
            }
        }
    }, []);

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

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrors({});

        // 驗證電話號碼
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

        // 儲存記住設備選項
        if (rememberDevice) {
            localStorage.setItem('rememberDevice', 'true');
            localStorage.setItem('lastPhoneNumber', phoneNumber);
        }

        // 發送驗證碼
        const success = await sendVerificationCode(phoneNumber);
        if (success) {
            navigate('/verify', { 
                state: { 
                    phoneNumber, 
                    isLogin: true,
                    rememberDevice,
                    userType: null // 登入時不需要指定用戶類型，由後端判斷
                } 
            });
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full space-y-8">
                <div>
                    <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900 font-zh">
                        登入您的帳戶
                    </h2>
                    <p className="mt-2 text-center text-sm text-gray-600 font-zh">
                        使用 WhatsApp 驗證碼快速登入
                    </p>
                </div>

                <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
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

                    {/* 記住設備選項 */}
                    <div className="flex items-center">
                        <input
                            id="rememberDevice"
                            name="rememberDevice"
                            type="checkbox"
                            className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                            checked={rememberDevice}
                            onChange={(e) => setRememberDevice(e.target.checked)}
                        />
                        <label htmlFor="rememberDevice" className="ml-2 block text-sm text-gray-900 font-zh">
                            記住此設備，下次快速登入
                        </label>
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
                            還沒有帳戶？{' '}
                            <Link to="/register" className="font-medium text-primary-600 hover:text-primary-500">
                                立即註冊
                            </Link>
                        </p>
                    </div>
                </form>

                <div className="mt-6">
                    <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-gray-300" />
                        </div>
                        <div className="relative flex justify-center text-sm">
                            <span className="px-2 bg-gray-50 text-gray-500 font-zh">或</span>
                        </div>
                    </div>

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
        </div>
    );
};

export default LoginPage;