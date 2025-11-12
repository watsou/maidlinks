"use strict";
// Jest 測試設定檔案
// 設定測試環境變數
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test_db';
process.env.REDIS_URL = 'redis://localhost:6379/1';
// 模擬 console 方法以減少測試輸出噪音
global.console = {
    ...console,
    log: jest.fn(),
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
};
// 全域測試工具函數
global.createMockUser = () => ({
    id: '123e4567-e89b-12d3-a456-426614174000',
    phoneNumber: '+852 1234 5678',
    userType: 'employer',
    facebookId: null,
    isVerified: false,
    createdAt: new Date(),
    lastLoginAt: new Date()
});
global.createMockHelperProfile = () => ({
    userId: '123e4567-e89b-12d3-a456-426614174000',
    personalInfo: {
        name: '張小美',
        age: 28,
        nationality: 'Philippines',
        languages: ['zh-TW', 'en']
    },
    workExperience: {
        yearsOfExperience: 3,
        skills: ['cooking', 'cleaning'],
        previousJobs: []
    },
    photos: [],
    documents: [],
    replyRate: 85.5,
    verificationStatus: {
        identity: true,
        workExperience: false,
        references: false,
        backgroundCheck: false
    }
});
global.createMockEmployerProfile = () => ({
    userId: '123e4567-e89b-12d3-a456-426614174000',
    preferences: {
        requiredSkills: ['cooking', 'cleaning'],
        experienceLevel: 'intermediate',
        languages: ['zh-TW', 'en']
    },
    contactHistory: []
});
// 清理函數
afterEach(() => {
    jest.clearAllMocks();
});
// 測試資料庫連接模擬
jest.mock('../config/database', () => ({
    db: {
        query: jest.fn(),
        connect: jest.fn(),
        end: jest.fn()
    },
    testDatabaseConnection: jest.fn().mockResolvedValue(true),
    closeDatabaseConnections: jest.fn().mockResolvedValue(undefined)
}));
//# sourceMappingURL=setup.js.map