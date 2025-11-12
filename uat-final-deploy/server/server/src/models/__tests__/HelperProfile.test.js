"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/// <reference path="../../types/jest.d.ts" />
const HelperProfile_1 = require("../HelperProfile");
// 模擬資料庫
jest.mock('../../config/database', () => ({
    db: {
        query: jest.fn()
    }
}));
describe('HelperProfileModel', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });
    describe('create', () => {
        it('應該成功建立外傭檔案', async () => {
            const mockProfile = {
                user_id: '123e4567-e89b-12d3-a456-426614174000',
                name: '張小美',
                age: 28,
                nationality: 'Philippines',
                languages: ['zh-TW', 'en'],
                years_of_experience: 3,
                skills: ['cooking', 'cleaning'],
                bio: '經驗豐富的家庭助理',
                hourly_rate: 150.00,
                availability: '週一至週五',
                reply_rate: 0,
                verification_status: JSON.stringify({
                    identity: false,
                    workExperience: false,
                    references: false,
                    backgroundCheck: false
                }),
                created_at: new Date(),
                updated_at: new Date()
            };
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rows: [mockProfile] });
            const result = await HelperProfile_1.HelperProfileModel.create({
                userId: '123e4567-e89b-12d3-a456-426614174000',
                name: '張小美',
                age: 28,
                nationality: 'Philippines',
                languages: ['zh-TW', 'en'],
                yearsOfExperience: 3,
                skills: ['cooking', 'cleaning']
            });
            expect(result.personalInfo.name).toBe('張小美');
            expect(result.personalInfo.age).toBe(28);
            expect(result.personalInfo.nationality).toBe('Philippines');
            expect(result.workExperience.yearsOfExperience).toBe(3);
        });
        it('應該拒絕無效的姓名', async () => {
            await expect(HelperProfile_1.HelperProfileModel.create({
                userId: '123e4567-e89b-12d3-a456-426614174000',
                name: 'A' // 太短
            })).rejects.toThrow('驗證失敗');
        });
        it('應該拒絕無效的年齡', async () => {
            await expect(HelperProfile_1.HelperProfileModel.create({
                userId: '123e4567-e89b-12d3-a456-426614174000',
                name: '張小美',
                age: 17 // 太年輕
            })).rejects.toThrow('驗證失敗');
        });
        it('應該要求用戶 ID', async () => {
            await expect(HelperProfile_1.HelperProfileModel.create({
                name: '張小美'
            })).rejects.toThrow('驗證失敗');
        });
    });
    describe('findByUserId', () => {
        it('應該找到存在的外傭檔案', async () => {
            const mockProfile = {
                user_id: '123e4567-e89b-12d3-a456-426614174000',
                name: '張小美',
                age: 28,
                nationality: 'Philippines',
                languages: ['zh-TW', 'en'],
                years_of_experience: 3,
                skills: ['cooking', 'cleaning'],
                reply_rate: 85.5,
                verification_status: JSON.stringify({
                    identity: true,
                    workExperience: false,
                    references: false,
                    backgroundCheck: false
                }),
                job_histories: [],
                photos: [],
                documents: []
            };
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rows: [mockProfile] });
            const result = await HelperProfile_1.HelperProfileModel.findByUserId('123e4567-e89b-12d3-a456-426614174000');
            expect(result).not.toBeNull();
            expect(result?.personalInfo.name).toBe('張小美');
            expect(result?.replyRate).toBe(85.5);
        });
        it('應該返回 null 如果檔案不存在', async () => {
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rows: [] });
            const result = await HelperProfile_1.HelperProfileModel.findByUserId('nonexistent-id');
            expect(result).toBeNull();
        });
    });
    describe('search', () => {
        it('應該根據條件搜尋外傭', async () => {
            const mockProfiles = [
                {
                    user_id: '123e4567-e89b-12d3-a456-426614174000',
                    name: '張小美',
                    nationality: 'Philippines',
                    age: 28,
                    years_of_experience: 3,
                    skills: ['cooking', 'cleaning'],
                    languages: ['zh-TW', 'en'],
                    reply_rate: 85.5,
                    verification_status: JSON.stringify({
                        identity: true,
                        workExperience: false,
                        references: false,
                        backgroundCheck: false
                    }),
                    photos: []
                }
            ];
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rows: mockProfiles });
            const result = await HelperProfile_1.HelperProfileModel.search({
                nationality: ['Philippines'],
                skills: ['cooking'],
                limit: 10
            });
            expect(result).toHaveLength(1);
            expect(result[0].personalInfo.nationality).toBe('Philippines');
        });
        it('應該支援年齡範圍搜尋', async () => {
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rows: [] });
            await HelperProfile_1.HelperProfileModel.search({
                ageRange: { min: 25, max: 35 }
            });
            expect(db.query).toHaveBeenCalledWith(expect.stringContaining('age BETWEEN'), expect.arrayContaining([25, 35]));
        });
    });
    describe('update', () => {
        it('應該成功更新外傭檔案', async () => {
            const mockProfile = {
                user_id: '123e4567-e89b-12d3-a456-426614174000',
                name: '張小美',
                age: 29, // 更新的年齡
                nationality: 'Philippines',
                languages: ['zh-TW', 'en'],
                years_of_experience: 4, // 更新的經驗
                skills: ['cooking', 'cleaning'],
                reply_rate: 85.5,
                verification_status: JSON.stringify({
                    identity: true,
                    workExperience: false,
                    references: false,
                    backgroundCheck: false
                })
            };
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rows: [mockProfile] });
            const result = await HelperProfile_1.HelperProfileModel.update('123e4567-e89b-12d3-a456-426614174000', {
                personalInfo: {
                    name: '張小美',
                    age: 29,
                    nationality: 'Philippines',
                    languages: ['zh-TW', 'en']
                },
                workExperience: {
                    yearsOfExperience: 4,
                    skills: ['cooking', 'cleaning'],
                    previousJobs: []
                }
            });
            expect(result?.personalInfo.age).toBe(29);
            expect(result?.workExperience.yearsOfExperience).toBe(4);
        });
        it('應該返回 null 如果檔案不存在', async () => {
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rows: [] });
            const result = await HelperProfile_1.HelperProfileModel.update('nonexistent-id', {
                personalInfo: {
                    name: '張小美',
                    age: 30,
                    nationality: 'Philippines',
                    languages: ['zh-TW', 'en']
                }
            });
            expect(result).toBeNull();
        });
    });
    describe('updateReplyRate', () => {
        it('應該成功更新回覆率', async () => {
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rowCount: 1 });
            await HelperProfile_1.HelperProfileModel.updateReplyRate('123e4567-e89b-12d3-a456-426614174000', 90.5);
            expect(db.query).toHaveBeenCalledWith(expect.stringContaining('UPDATE helper_profiles'), [90.5, '123e4567-e89b-12d3-a456-426614174000']);
        });
    });
    describe('delete', () => {
        it('應該成功刪除外傭檔案', async () => {
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rowCount: 1 });
            const result = await HelperProfile_1.HelperProfileModel.delete('123e4567-e89b-12d3-a456-426614174000');
            expect(result).toBe(true);
        });
        it('應該返回 false 如果檔案不存在', async () => {
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rowCount: 0 });
            const result = await HelperProfile_1.HelperProfileModel.delete('nonexistent-id');
            expect(result).toBe(false);
        });
    });
    describe('getFeatured', () => {
        it('應該獲取熱門外傭列表', async () => {
            const mockProfiles = [
                {
                    user_id: '123e4567-e89b-12d3-a456-426614174000',
                    name: '張小美',
                    nationality: 'Philippines',
                    reply_rate: 95.0,
                    verification_status: JSON.stringify({ identity: true }),
                    photos: []
                }
            ];
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rows: mockProfiles });
            const result = await HelperProfile_1.HelperProfileModel.getFeatured(5);
            expect(result).toHaveLength(1);
            expect(db.query).toHaveBeenCalledWith(expect.stringContaining("verification_status->>'identity' = 'true'"), [5]);
        });
    });
    describe('calculateProfileCompleteness', () => {
        it('應該正確計算檔案完整度', () => {
            const completeProfile = {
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
                    previousJobs: [{ id: '1', employer: 'Test' }]
                },
                photos: [{ id: '1' }],
                documents: [{ id: '1' }],
                replyRate: 85.5,
                verificationStatus: {
                    identity: true,
                    workExperience: false,
                    references: false,
                    backgroundCheck: false
                }
            };
            const completeness = HelperProfile_1.HelperProfileModel.calculateProfileCompleteness(completeProfile);
            expect(completeness).toBeGreaterThan(0);
            expect(completeness).toBeLessThanOrEqual(100);
        });
        it('應該為空檔案返回低完整度', () => {
            const emptyProfile = {
                userId: '123e4567-e89b-12d3-a456-426614174000',
                personalInfo: {
                    name: '',
                    age: 0,
                    nationality: '',
                    languages: []
                },
                workExperience: {
                    yearsOfExperience: 0,
                    skills: [],
                    previousJobs: []
                },
                photos: [],
                documents: [],
                replyRate: 0,
                verificationStatus: {
                    identity: false,
                    workExperience: false,
                    references: false,
                    backgroundCheck: false
                }
            };
            const completeness = HelperProfile_1.HelperProfileModel.calculateProfileCompleteness(emptyProfile);
            expect(completeness).toBe(0);
        });
    });
    describe('exists', () => {
        it('應該檢查檔案是否存在', async () => {
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rows: [{ exists: true }] });
            const result = await HelperProfile_1.HelperProfileModel.exists('123e4567-e89b-12d3-a456-426614174000');
            expect(result).toBe(true);
        });
        it('應該為空 ID 返回 false', async () => {
            const result = await HelperProfile_1.HelperProfileModel.exists('');
            expect(result).toBe(false);
        });
    });
    describe('serialize', () => {
        it('應該序列化公開資訊', () => {
            const profile = {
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
            };
            const serialized = HelperProfile_1.HelperProfileModel.serialize(profile, false);
            expect(serialized.personalInfo?.age).toBeUndefined();
            expect(serialized.personalInfo?.name).toBe('張小美');
            expect(serialized.documents).toBeUndefined();
        });
        it('應該包含私人資訊當 includePrivateInfo 為 true', () => {
            const profile = {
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
            };
            const serialized = HelperProfile_1.HelperProfileModel.serialize(profile, true);
            expect(serialized.personalInfo?.age).toBe(28);
            expect(serialized.documents).toBeDefined();
        });
    });
    describe('validateProfileData', () => {
        it('應該驗證有效的檔案資料', () => {
            expect(() => {
                HelperProfile_1.HelperProfileModel.validateProfileData({
                    personalInfo: {
                        name: '張小美',
                        age: 28,
                        nationality: 'Philippines',
                        languages: ['zh-TW', 'en']
                    }
                });
            }).not.toThrow();
        });
        it('應該拒絕無效的檔案資料', () => {
            expect(() => {
                HelperProfile_1.HelperProfileModel.validateProfileData({
                    personalInfo: {
                        name: 'A', // 太短
                        age: 17, // 太年輕
                        nationality: 'Philippines',
                        languages: ['zh-TW', 'en']
                    }
                });
            }).toThrow('驗證失敗');
        });
    });
});
//# sourceMappingURL=HelperProfile.test.js.map