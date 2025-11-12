"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const HelperProfile_1 = require("../models/HelperProfile");
const auth_1 = require("../middleware/auth");
const validation_1 = require("../utils/validation");
const router = express_1.default.Router();
// 建立或更新外傭個人資訊
router.post('/helper/personal-info', auth_1.authenticateToken, async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({
                success: false,
                error: '未授權的請求'
            });
        }
        const { name, age, nationality, languages } = req.body;
        // 檢查是否已存在檔案
        const existingProfile = await HelperProfile_1.HelperProfileModel.findByUserId(userId);
        let profile;
        if (existingProfile) {
            // 更新現有檔案
            profile = await HelperProfile_1.HelperProfileModel.update(userId, {
                personalInfo: {
                    name,
                    age: parseInt(age),
                    nationality,
                    languages: Array.isArray(languages) ? languages : []
                }
            });
        }
        else {
            // 建立新檔案
            profile = await HelperProfile_1.HelperProfileModel.create({
                userId,
                name,
                age: parseInt(age),
                nationality,
                languages: Array.isArray(languages) ? languages : []
            });
        }
        res.json({
            success: true,
            data: profile,
            message: '個人資訊已成功儲存'
        });
    }
    catch (error) {
        console.error('儲存個人資訊時發生錯誤:', error);
        if (error instanceof validation_1.ValidationError) {
            return res.status(400).json({
                success: false,
                error: error.message,
                data: error.errors
            });
        }
        res.status(500).json({
            success: false,
            error: '儲存個人資訊時發生錯誤'
        });
    }
});
// 獲取外傭個人資訊
router.get('/helper/personal-info', auth_1.authenticateToken, async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({
                success: false,
                error: '未授權的請求'
            });
        }
        const profile = await HelperProfile_1.HelperProfileModel.findByUserId(userId);
        if (!profile) {
            return res.json({
                success: true,
                data: null,
                message: '尚未建立個人檔案'
            });
        }
        res.json({
            success: true,
            data: profile,
            message: '成功獲取個人資訊'
        });
    }
    catch (error) {
        console.error('獲取個人資訊時發生錯誤:', error);
        res.status(500).json({
            success: false,
            error: '獲取個人資訊時發生錯誤'
        });
    }
});
// 更新工作經驗
router.post('/helper/work-experience', auth_1.authenticateToken, async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({
                success: false,
                error: '未授權的請求'
            });
        }
        const { yearsOfExperience, skills, previousJobs } = req.body;
        const profile = await HelperProfile_1.HelperProfileModel.update(userId, {
            workExperience: {
                yearsOfExperience: parseInt(yearsOfExperience) || 0,
                skills: Array.isArray(skills) ? skills : [],
                previousJobs: Array.isArray(previousJobs) ? previousJobs : []
            }
        });
        if (!profile) {
            return res.status(404).json({
                success: false,
                error: '找不到用戶檔案'
            });
        }
        res.json({
            success: true,
            data: profile,
            message: '工作經驗已成功更新'
        });
    }
    catch (error) {
        console.error('更新工作經驗時發生錯誤:', error);
        if (error instanceof validation_1.ValidationError) {
            return res.status(400).json({
                success: false,
                error: error.message,
                data: error.errors
            });
        }
        res.status(500).json({
            success: false,
            error: '更新工作經驗時發生錯誤'
        });
    }
});
// 獲取檔案完整度
router.get('/helper/completeness', auth_1.authenticateToken, async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({
                success: false,
                error: '未授權的請求'
            });
        }
        const profile = await HelperProfile_1.HelperProfileModel.findByUserId(userId);
        if (!profile) {
            return res.json({
                success: true,
                data: { completeness: 0 },
                message: '尚未建立個人檔案'
            });
        }
        const completeness = HelperProfile_1.HelperProfileModel.calculateProfileCompleteness(profile);
        res.json({
            success: true,
            data: { completeness },
            message: '成功計算檔案完整度'
        });
    }
    catch (error) {
        console.error('計算檔案完整度時發生錯誤:', error);
        res.status(500).json({
            success: false,
            error: '計算檔案完整度時發生錯誤'
        });
    }
});
exports.default = router;
//# sourceMappingURL=profiles.js.map