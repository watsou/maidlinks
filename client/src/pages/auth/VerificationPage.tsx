import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const VerificationPage: React.FC = () => {
    const [code, setCode] = useState('');
    const [timeLeft, setTimeLeft] = useState(300); // 5 分鐘
    const [canResend, setCanResend] = useState(false);
    const [errors, setErrors] = useState<{ [key: string]: string }>({});
    const [codeDigits, setCodeDigits] = useState(['', '', '', '', '', '']);

    const location = useLocation();
    const navigate = useNavigate();
    const { login, sendVerificationCode, isLoading, error } = useAuth();

    const { phoneNumber, userType, isLogin } = location.state || {};

    // 倒數計時器
    useEffect(() => {
        if (timeLeft > 0) {
            const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
            return () => clearTimeout(timer);
        } else {
            setCanResend(true);
        }
    }, [timeLeft]);

    // 如果沒有電話號碼，重定向到註冊頁面
    useEffect(() => {
        if (!phoneNumber) {
            navigate('/register');
        }
    }, [phoneNumber, navigate]);

    const formatTime = (seconds: number): string => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrors({});

        if (!code) {
            setErrors({ code: '請輸入驗證碼' });
            return;
        }

        if (code.length !== 6) {
            setErrors({ code: '驗證碼必須是 6 位數字' });
            return;
        }

        const success = await login(phoneNumber, code);
        if (success) {
            // 根據用戶類型導向不同頁面
            const userType = localStorage.getItem('userType');
            if (userType === 'employer') {
                navigate('/employer/dashboard');
            } else if (userType === 'helper') {
                navigate('/helper/dashboard');
            } else {
                navigate('/dashboard'); // 預設頁面
            }
        }
    };

    const handleResend = async () => {
        if (!canResend) return;

        setErrors({});
        const success = await sendVerificationCode(phoneNumber);
        if (success) {
            setTimeLeft(300);
            setCanResend(false);
            setCode('');
            setCodeDigits(['', '', '', '', '', '']);
            
            // 顯示成功訊息
            const successMessage = document.createElement('div');
            successMessage.className = 'fixed top-4 right-4 bg-success-100 border border-success-400 text-success-700 px-4 py-3 rounded z-50';
            successMessage.innerHTML = '<span class="font-zh">驗證碼已重新發送</span>';
            document.body.appendChild(successMessage);
            
            setTimeout(() => {
                document.body.removeChild(successMessage);
            }, 3000);
        }
    };

    const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value.replace(/\D/g, '').slice(0, 6);
        setCode(value);
        
        // 更新數字陣列
        const digits = value.split('');
        const newDigits = [...digits, ...Array(6 - digits.length).fill('')];
        setCodeDigits(newDigits);
        
        // 清除錯誤訊息
        if (errors.code && value.length > 0) {
            setErrors(prev => ({ ...prev, code: '' }));
        }
        
        // 自動提交當輸入6位數字時
        if (value.length === 6) {
            setTimeout(() => {
                const form = document.getElementById('verification-form') as HTMLFormElement;
                if (form) {
                    form.requestSubmit();
                }
            }, 100);
        }
    };

    const handleDigitChange = (index: number, value: string) => {
        const digit = value.replace(/\D/g, '').slice(-1);
        const newDigits = [...codeDigits];
        newDigits[index] = digit;
        setCodeDigits(newDigits);
        
        const newCode = newDigits.join('');
        setCode(newCode);
        
        // 清除錯誤訊息
        if (errors.code && newCode.length > 0) {
            setErrors(prev => ({ ...prev, code: '' }));
        }
        
        // 自動跳到下一個輸入框
        if (digit && index < 5) {
            const nextInput = document.getElementById(`digit-${index + 1}`) as HTMLInputElement;
            if (nextInput) {
                nextInput.focus();
            }
        }
        
        // 自動提交當輸入6位數字時
        if (newCode.length === 6) {
            setTimeout(() => {
                const form = document.getElementById('verification-form') as HTMLFormElement;
                if (form) {
                    form.requestSubmit();
                }
            }, 100);
        }
    };

    const handleDigitKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Backspace' && !codeDigits[index] && index > 0) {
            const prevInput = document.getElementById(`digit-${index - 1}`) as HTMLInputElement;
            if (prevInput) {
                prevInput.focus();
            }
        }
    };

    const handlePaste = (e: React.ClipboardEvent) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
        
        if (pastedData.length > 0) {
            setCode(pastedData);
            const digits = pastedData.split('');
            const newDigits = [...digits, ...Array(6 - digits.length).fill('')];
            setCodeDigits(newDigits);
            
            // 清除錯誤訊息
            if (errors.code) {
                setErrors(prev => ({ ...prev, code: '' }));
            }
            
            // 自動提交如果是完整的6位數字
            if (pastedData.length === 6) {
                setTimeout(() => {
                    const form = document.getElementById('verification-form') as HTMLFormElement;
                    if (form) {
                        form.requestSubmit();
                    }
                }, 100);
            }
        }
    };

    if (!phoneNumber) {
        return null;
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full space-y-8">
                <div>
                    <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900 font-zh">
                        輸入驗證碼
                    </h2>
                    <p className="mt-2 text-center text-sm text-gray-600 font-zh">
                        我們已發送 6 位數驗證碼到
                    </p>
                    <p className="text-center text-sm font-medium text-gray-900">
                        {phoneNumber}
                    </p>
                    {userType && !isLogin && (
                        <p className="mt-1 text-center text-xs text-gray-500 font-zh">
                            註冊為：{userType === 'employer' ? '僱主' : '外傭'}
                        </p>
                    )}
                </div>

                <form id="verification-form" className="mt-8 space-y-6" onSubmit={handleSubmit}>
                    <div>
                        <label className="sr-only">驗證碼</label>
                        
                        {/* 個別數字輸入框 */}
                        <div className="flex justify-center space-x-3 mb-4" onPaste={handlePaste}>
                            {codeDigits.map((digit, index) => (
                                <input
                                    key={index}
                                    id={`digit-${index}`}
                                    type="text"
                                    inputMode="numeric"
                                    pattern="[0-9]*"
                                    maxLength={1}
                                    className={`w-12 h-12 text-center text-xl font-semibold border-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 transition-colors ${
                                        errors.code 
                                            ? 'border-error-300 focus:border-error-500' 
                                            : digit 
                                                ? 'border-primary-300 bg-primary-50' 
                                                : 'border-gray-300 hover:border-gray-400'
                                    }`}
                                    value={digit}
                                    onChange={(e) => handleDigitChange(index, e.target.value)}
                                    onKeyDown={(e) => handleDigitKeyDown(index, e)}
                                />
                            ))}
                        </div>
                        
                        {/* 隱藏的完整輸入框用於表單提交 */}
                        <input
                            type="hidden"
                            name="code"
                            value={code}
                            required
                        />
                        
                        {/* 備用單一輸入框（小螢幕使用） */}
                        <div className="sm:hidden">
                            <input
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                className={`input text-center text-xl tracking-widest ${errors.code ? 'input-error' : ''}`}
                                placeholder="輸入 6 位驗證碼"
                                value={code}
                                onChange={handleCodeChange}
                                maxLength={6}
                            />
                        </div>
                        
                        {errors.code && (
                            <p className="mt-2 text-sm text-error-600 font-zh text-center">{errors.code}</p>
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
                            disabled={isLoading || !code}
                            className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                        >
                            {isLoading ? (
                                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            ) : null}
                            <span className="font-zh">
                                {isLoading ? '驗證中...' : '確認驗證碼'}
                            </span>
                        </button>
                    </div>

                    <div className="text-center space-y-2">
                        <p className="text-sm text-gray-600 font-zh">
                            {timeLeft > 0 ? (
                                <>驗證碼將在 <span className="font-medium text-primary-600">{formatTime(timeLeft)}</span> 後過期</>
                            ) : (
                                <span className="text-error-600">驗證碼已過期</span>
                            )}
                        </p>

                        <button
                            type="button"
                            onClick={handleResend}
                            disabled={!canResend || isLoading}
                            className="text-sm font-medium text-primary-600 hover:text-primary-500 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors duration-200"
                        >
                            <span className="font-zh">
                                {canResend ? '重新發送驗證碼' : `${formatTime(timeLeft)} 後可重新發送`}
                            </span>
                        </button>
                    </div>
                </form>

                <div className="text-center">
                    <button
                        onClick={() => navigate(isLogin ? '/login' : '/register')}
                        className="text-sm font-medium text-gray-600 hover:text-gray-500 transition-colors duration-200"
                    >
                        <span className="font-zh">返回上一步</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default VerificationPage;