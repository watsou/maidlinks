"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/// <reference path="../../types/jest.d.ts" />
const User_1 = require("../User");
// 模擬資料庫
jest.mock('../../config/database', () => ({
    db: {
        query: jest.fn()
    }
}));
describe('UserModel', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });
    describe('create', () => {
        it('應該成功建立用戶', async () => {
            const mockUser = {
                id: '123e4567-e89b-12d3-a456-426614174000',
                phone_number: '+852 1234 5678',
                user_type: 'employer',
                facebook_id: null,
                is_verified: false,
                created_at: new Date(),
                updated_at: new Date(),
                last_login_at: null
            };
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rows: [mockUser] });
            const result = await User_1.UserModel.create({
                phoneNumber: '+852 1234 5678',
                userType: 'employer'
            });
            expect(result.phoneNumber).toBe('+852 1234 5678');
            expect(result.userType).toBe('employer');
            expect(result.isVerified).toBe(false);
        });
        it('應該拒絕無效的電話號碼', async () => {
            await expect(User_1.UserModel.create({
                phoneNumber: 'invalid-phone',
                userType: 'employer'
            })).rejects.toThrow('驗證失敗');
        });
        it('應該拒絕無效的用戶類型', async () => {
            await expect(User_1.UserModel.create({
                phoneNumber: '+852 1234 5678',
                userType: 'invalid'
            })).rejects.toThrow('驗證失敗');
        });
        it('應該要求電話號碼或 Facebook ID', async () => {
            await expect(User_1.UserModel.create({
                userType: 'employer'
            })).rejects.toThrow('驗證失敗');
        });
    });
    describe('findByPhoneNumber', () => {
        it('應該找到存在的用戶', async () => {
            const mockUser = {
                id: '123e4567-e89b-12d3-a456-426614174000',
                phone_number: '+852 1234 5678',
                user_type: 'employer',
                facebook_id: null,
                is_verified: true,
                created_at: new Date(),
                updated_at: new Date(),
                last_login_at: new Date()
            };
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rows: [mockUser] });
            const result = await User_1.UserModel.findByPhoneNumber('+852 1234 5678');
            expect(result).not.toBeNull();
            expect(result?.phoneNumber).toBe('+852 1234 5678');
        });
        it('應該返回 null 如果用戶不存在', async () => {
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rows: [] });
            const result = await User_1.UserModel.findByPhoneNumber('+852 9999 9999');
            expect(result).toBeNull();
        });
    });
    describe('update', () => {
        it('應該成功更新用戶資訊', async () => {
            const mockUser = {
                id: '123e4567-e89b-12d3-a456-426614174000',
                phone_number: '+852 1234 5678',
                user_type: 'employer',
                facebook_id: null,
                is_verified: true,
                created_at: new Date(),
                updated_at: new Date(),
                last_login_at: new Date()
            };
            const { db } = require('../../config/database');
            db.query.mockResolvedValue({ rows: [mockUser] });
            const result = await User_1.UserModel.update('123e4567-e89b-12d3-a456-426614174000', {
                isVerified: true
            });
            expect(result?.isVerified).toBe(true);
        });
    });
    describe('validateUserData', () => {
        it('應該驗證有效的用戶資料', () => {
            expect(() => {
                User_1.UserModel.validateUserData({
                    phoneNumber: '+852 1234 5678',
                    userType: 'employer'
                });
            }).not.toThrow();
        });
        it('應該拒絕無效的電話號碼', () => {
            expect(() => {
                User_1.UserModel.validateUserData({
                    phoneNumber: 'invalid-phone'
                });
            }).toThrow('驗證失敗');
        });
    });
    describe('serialize', () => {
        it('應該移除敏感資訊', () => {
            const user = {
                id: '123e4567-e89b-12d3-a456-426614174000',
                phoneNumber: '+852 1234 5678',
                userType: 'employer',
                facebookId: undefined,
                isVerified: true,
                createdAt: new Date(),
                lastLoginAt: new Date()
            };
            const serialized = User_1.UserModel.serialize(user);
            expect(serialized).not.toHaveProperty('lastLoginAt');
            expect(serialized.phoneNumber).toBe('+852 1234 5678');
        });
    });
});
//# sourceMappingURL=User.test.js.map