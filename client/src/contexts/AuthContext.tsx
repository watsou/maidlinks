import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

// 直接定義類型以避免循環依賴
interface User {
  id: string;
  phoneNumber: string;
  userType: 'employer' | 'helper';
  facebookId?: string;
  createdAt: Date;
  lastLoginAt: Date;
  isVerified: boolean;
}

interface AuthContextType {
  user: User | null;
  login: (phoneNumber: string, code: string) => Promise<boolean>;
  loginWithFacebook: (accessToken: string) => Promise<boolean>;
  logout: () => void;
  sendVerificationCode: (phoneNumber: string) => Promise<boolean>;
  isLoading: boolean;
  error: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 檢查本地儲存的 token
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      // TODO: 驗證 token 並獲取用戶資訊
      console.log('Found token, will validate in next implementation');
    }
  }, []);

  const sendVerificationCode = async (phoneNumber: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    
    try {
      // TODO: 實作 API 呼叫
      console.log('Sending verification code to:', phoneNumber);
      
      // 模擬 API 呼叫
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setIsLoading(false);
      return true;
    } catch (err) {
      setError('發送驗證碼失敗，請稍後再試');
      setIsLoading(false);
      return false;
    }
  };

  const login = async (phoneNumber: string, code: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    
    try {
      // TODO: 實作 API 呼叫
      console.log('Logging in with:', phoneNumber, code);
      
      // 模擬 API 呼叫
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // 模擬用戶類型檢測（實際應由後端 API 返回）
      // 這裡可以根據電話號碼或其他邏輯來判斷用戶類型
      const isEmployer = phoneNumber.includes('852') || phoneNumber.includes('853'); // 港澳地區假設為僱主
      
      // 模擬成功登入
      const mockUser: User = {
        id: isEmployer ? '1' : '2',
        phoneNumber,
        userType: isEmployer ? 'employer' : 'helper',
        createdAt: new Date(),
        lastLoginAt: new Date(),
        isVerified: true,
      };
      
      setUser(mockUser);
      localStorage.setItem('token', 'mock-jwt-token');
      localStorage.setItem('userType', mockUser.userType);
      setIsLoading(false);
      return true;
    } catch (err) {
      setError('登入失敗，請檢查驗證碼');
      setIsLoading(false);
      return false;
    }
  };

  const loginWithFacebook = async (accessToken: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    
    try {
      // TODO: 實作 Facebook OAuth
      console.log('Facebook login with token:', accessToken);
      
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const mockUser: User = {
        id: '2',
        phoneNumber: '',
        userType: 'helper',
        facebookId: 'facebook-user-id',
        createdAt: new Date(),
        lastLoginAt: new Date(),
        isVerified: true,
      };
      
      setUser(mockUser);
      localStorage.setItem('token', 'mock-jwt-token');
      setIsLoading(false);
      return true;
    } catch (err) {
      setError('Facebook 登入失敗');
      setIsLoading(false);
      return false;
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
  };

  const value: AuthContextType = {
    user,
    login,
    loginWithFacebook,
    logout,
    sendVerificationCode,
    isLoading,
    error,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};