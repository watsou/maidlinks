"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/// <reference path="../../types/jest.d.ts" />
const EmployerProfile_1 = require("../EmployerProfile");
// 模擬資料庫
jest.mock('../../config/database', () => ({
    db: {
        query: jest.fn()
    }
}));
describe('EmployerProfileModel', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });
    describe('create', () => {
        it('應該成功建立僱主檔案', async () => {
            const mockProfile = {
                user_id: '123e4567-e89b-12d3-a456-426614174000',
                company_name: '家庭服務有限公司',
                contact_person: '李先生',
                address: '香港中環',
                preferences: JSON.stringify({
                    requiredSkills: ['cooking', 'cleaning'],
                    experienceLevel: 'intermediate',
                    languages: ['zh-TW', 'en']
                }),
                created_at: new Date(),
                updated_at: new Date()
            };
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rows: [mockProfile] });
            const result = await EmployerProfile_1.EmployerProfileModel.create({
                userId: '123e4567-e89b-12d3-a456-426614174000',
                companyName: '家庭服務有限公司',
                contactPerson: '李先生',
                address: '香港中環',
                preferences: {
                    requiredSkills: ['cooking', 'cleaning'],
                    experienceLevel: 'intermediate',
                    languages: ['zh-TW', 'en']
                }
            });
            expect(result.userId).toBe('123e4567-e89b-12d3-a456-426614174000');
            expect(result.preferences.requiredSkills).toContain('cooking');
            expect(result.preferences.experienceLevel).toBe('intermediate');
        });
        it('應該要求用戶 ID', async () => {
            await expect(EmployerProfile_1.EmployerProfileModel.create({
                companyName: '家庭服務有限公司'
            })).rejects.toThrow('驗證失敗');
        });
        it('應該驗證偏好設定', async () => {
            await expect(EmployerProfile_1.EmployerProfileModel.create({
                userId: '123e4567-e89b-12d3-a456-426614174000',
                preferences: {
                    requiredSkills: [], // 空陣列應該被拒絕
                    experienceLevel: 'intermediate',
                    languages: ['zh-TW']
                }
            })).rejects.toThrow('驗證失敗');
        });
        it('應該接受沒有偏好設定的檔案', async () => {
            const mockProfile = {
                user_id: '123e4567-e89b-12d3-a456-426614174000',
                company_name: null,
                contact_person: null,
                address: null,
                preferences: JSON.stringify({}),
                created_at: new Date(),
                updated_at: new Date()
            };
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rows: [mockProfile] });
            const result = await EmployerProfile_1.EmployerProfileModel.create({
                userId: '123e4567-e89b-12d3-a456-426614174000'
            });
            expect(result.userId).toBe('123e4567-e89b-12d3-a456-426614174000');
        });
    });
    describe('findByUserId', () => {
        it('應該找到存在的僱主檔案', async () => {
            const mockProfile = {
                user_id: '123e4567-e89b-12d3-a456-426614174000',
                company_name: '家庭服務有限公司',
                contact_person: '李先生',
                address: '香港中環',
                preferences: JSON.stringify({
                    requiredSkills: ['cooking', 'cleaning'],
                    experienceLevel: 'intermediate',
                    languages: ['zh-TW', 'en']
                }),
                contact_history: [
                    {
                        helperId: 'helper-1',
                        contactedAt: new Date(),
                        status: 'contacted'
                    }
                ]
            };
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rows: [mockProfile] });
            const result = await EmployerProfile_1.EmployerProfileModel.findByUserId('123e4567-e89b-12d3-a456-426614174000');
            expect(result).not.toBeNull();
            expect(result?.userId).toBe('123e4567-e89b-12d3-a456-426614174000');
            expect(result?.preferences.requiredSkills).toContain('cooking');
        });
        it('應該返回 null 如果檔案不存在', async () => {
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rows: [] });
            const result = await EmployerProfile_1.EmployerProfileModel.findByUserId('nonexistent-id');
            expect(result).toBeNull();
        });
    });
    describe('update', () => {
        it('應該成功更新僱主檔案', async () => {
            const mockProfile = {
                user_id: '123e4567-e89b-12d3-a456-426614174000',
                preferences: JSON.stringify({
                    requiredSkills: ['cooking', 'cleaning', 'childcare'], // 更新的技能
                    experienceLevel: 'experienced', // 更新的經驗等級
                    languages: ['zh-TW', 'en']
                }),
                contact_history: []
            };
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rows: [mockProfile] });
            const result = await EmployerProfile_1.EmployerProfileModel.update('123e4567-e89b-12d3-a456-426614174000', {
                preferences: {
                    requiredSkills: ['cooking', 'cleaning', 'childcare'],
                    experienceLevel: 'experienced',
                    languages: ['zh-TW', 'en']
                }
            });
            expect(result?.preferences.requiredSkills).toContain('childcare');
            expect(result?.preferences.experienceLevel).toBe('experienced');
        });
        it('應該返回現有檔案如果沒有更新', async () => {
            const mockProfile = {
                user_id: '123e4567-e89b-12d3-a456-426614174000',
                preferences: JSON.stringify({
                    requiredSkills: ['cooking'],
                    experienceLevel: 'intermediate',
                    languages: ['zh-TW']
                }),
                contact_history: []
            };
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rows: [mockProfile] });
            // 模擬 findByUserId 調用
            EmployerProfile_1.EmployerProfileModel.findByUserId = jest.fn().mockResolvedValue({
                userId: '123e4567-e89b-12d3-a456-426614174000',
                preferences: {
                    requiredSkills: ['cooking'],
                    experienceLevel: 'intermediate',
                    languages: ['zh-TW']
                },
                contactHistory: []
            });
            const result = await EmployerProfile_1.EmployerProfileModel.update('123e4567-e89b-12d3-a456-426614174000', {});
            expect(result?.userId).toBe('123e4567-e89b-12d3-a456-426614174000');
        });
    });
    describe('addContactRecord', () => {
        it('應該成功新增聯繫記錄', async () => {
            const mockRecord = {
                helper_id: 'helper-123',
                contacted_at: new Date(),
                status: 'contacted'
            };
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rows: [mockRecord] });
            const result = await EmployerProfile_1.EmployerProfileModel.addContactRecord('employer-123', 'helper-123');
            expect(result.helperId).toBe('helper-123');
            expect(result.status).toBe('contacted');
            expect(db.query).toHaveBeenCalledWith(expect.stringContaining('INSERT INTO contact_records'), ['employer-123', 'helper-123', 'contacted']);
        });
    });
    describe('updateContactStatus', () => {
        it('應該成功更新聯繫狀態', async () => {
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rowCount: 1 });
            const result = await EmployerProfile_1.EmployerProfileModel.updateContactStatus('employer-123', 'helper-123', 'hired');
            expect(result).toBe(true);
            expect(db.query).toHaveBeenCalledWith(expect.stringContaining('UPDATE contact_records'), ['hired', 'employer-123', 'helper-123']);
        });
        it('應該返回 false 如果記錄不存在', async () => {
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rowCount: 0 });
            const result = await EmployerProfile_1.EmployerProfileModel.updateContactStatus('employer-123', 'nonexistent-helper', 'hired');
            expect(result).toBe(false);
        });
    });
    describe('getContactHistory', () => {
        it('應該獲取聯繫歷史記錄', async () => {
            const mockHistory = [
                {
                    helper_id: 'helper-1',
                    contacted_at: new Date(),
                    status: 'contacted',
                    updated_at: new Date(),
                    helper_name: '張小美',
                    helper_photo: 'photo-url'
                },
                {
                    helper_id: 'helper-2',
                    contacted_at: new Date(),
                    status: 'hired',
                    updated_at: new Date(),
                    helper_name: '李小花',
                    helper_photo: null
                }
            ];
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rows: mockHistory });
            const result = await EmployerProfile_1.EmployerProfileModel.getContactHistory('employer-123', 10);
            expect(result).toHaveLength(2);
            expect(result[0].helperId).toBe('helper-1');
            expect(result[1].status).toBe('hired');
            expect(db.query).toHaveBeenCalledWith(expect.stringContaining('FROM contact_records cr'), ['employer-123', 10]);
        });
    });
    describe('delete', () => {
        it('應該成功刪除僱主檔案', async () => {
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rowCount: 1 });
            const result = await EmployerProfile_1.EmployerProfileModel.delete('123e4567-e89b-12d3-a456-426614174000');
            expect(result).toBe(true);
        });
        it('應該返回 false 如果檔案不存在', async () => {
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rowCount: 0 });
            const result = await EmployerProfile_1.EmployerProfileModel.delete('nonexistent-id');
            expect(result).toBe(false);
        });
    });
    describe('getStats', () => {
        it('應該獲取僱主統計資料', async () => {
            const mockStats = {
                total_contacts: '15',
                pending_replies: '3',
                hired_helpers: '2',
                active_conversations: '5'
            };
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rows: [mockStats] });
            const result = await EmployerProfile_1.EmployerProfileModel.getStats('employer-123');
            expect(result.totalContacts).toBe(15);
            expect(result.pendingReplies).toBe(3);
            expect(result.hiredHelpers).toBe(2);
            expect(result.activeConversations).toBe(5);
        });
    });
    describe('exists', () => {
        it('應該檢查檔案是否存在', async () => {
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rows: [{ exists: true }] });
            const result = await EmployerProfile_1.EmployerProfileModel.exists('123e4567-e89b-12d3-a456-426614174000');
            expect(result).toBe(true);
        });
        it('應該為空 ID 返回 false', async () => {
            const result = await EmployerProfile_1.EmployerProfileModel.exists('');
            expect(result).toBe(false);
        });
    });
    describe('serialize', () => {
        it('應該序列化僱主檔案資料', () => {
            const profile = {
                userId: '123e4567-e89b-12d3-a456-426614174000',
                preferences: {
                    requiredSkills: ['cooking', 'cleaning'],
                    experienceLevel: 'intermediate',
                    languages: ['zh-TW', 'en']
                },
                contactHistory: Array.from({ length: 15 }, (_, i) => ({
                    helperId: `helper-${i}`,
                    contactedAt: new Date(),
                    status: 'contacted'
                }))
            };
            const serialized = EmployerProfile_1.EmployerProfileModel.serialize(profile);
            expect(serialized.userId).toBe('123e4567-e89b-12d3-a456-426614174000');
            expect(serialized.preferences?.requiredSkills).toContain('cooking');
            expect(serialized.contactHistory?.length).toBe(10); // 應該限制為 10 筆
        });
    });
    describe('validateProfileData', () => {
        it('應該驗證有效的檔案資料', () => {
            expect(() => {
                EmployerProfile_1.EmployerProfileModel.validateProfileData({
                    preferences: {
                        requiredSkills: ['cooking', 'cleaning'],
                        experienceLevel: 'intermediate',
                        languages: ['zh-TW', 'en']
                    }
                });
            }).not.toThrow();
        });
        it('應該拒絕無效的偏好設定', () => {
            expect(() => {
                EmployerProfile_1.EmployerProfileModel.validateProfileData({
                    preferences: {
                        requiredSkills: [], // 空陣列應該被拒絕
                        experienceLevel: 'invalid',
                        languages: ['zh-TW']
                    }
                });
            }).toThrow('驗證失敗');
        });
        it('應該接受沒有偏好設定的資料', () => {
            expect(() => {
                EmployerProfile_1.EmployerProfileModel.validateProfileData({});
            }).not.toThrow();
        });
    });
});
//# sourceMappingURL=EmployerProfile.test.js.map