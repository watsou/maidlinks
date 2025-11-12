"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const SearchService_1 = require("../services/SearchService");
const validation_1 = require("../utils/validation");
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// 搜尋外傭
router.get('/helpers', auth_1.authenticateToken, async (req, res) => {
    try {
        // 解析查詢參數
        const criteria = {};
        if (req.query.name) {
            criteria.name = req.query.name;
        }
        if (req.query.nationality) {
            criteria.nationality = Array.isArray(req.query.nationality)
                ? req.query.nationality
                : [req.query.nationality];
        }
        if (req.query.minAge && req.query.maxAge) {
            criteria.ageRange = {
                min: parseInt(req.query.minAge),
                max: parseInt(req.query.maxAge)
            };
        }
        if (req.query.experienceLevel) {
            criteria.experienceLevel = req.query.experienceLevel;
        }
        if (req.query.skills) {
            criteria.skills = Array.isArray(req.query.skills)
                ? req.query.skills
                : [req.query.skills];
        }
        if (req.query.languages) {
            criteria.languages = Array.isArray(req.query.languages)
                ? req.query.languages
                : [req.query.languages];
        }
        if (req.query.minReplyRate) {
            criteria.minReplyRate = parseFloat(req.query.minReplyRate);
        }
        const page = parseInt(req.query.page) || 1;
        const limit = Math.min(parseInt(req.query.limit) || 20, 50);
        const sortBy = req.query.sortBy || 'relevance';
        // 驗證搜尋條件
        const validatedCriteria = (0, validation_1.validate)(validation_1.searchCriteriaSchema, criteria);
        // 執行搜尋
        const searchResults = await SearchService_1.SearchService.searchHelpers({
            ...validatedCriteria,
            page,
            limit,
            sortBy
        });
        res.json({
            success: true,
            data: searchResults
        });
    }
    catch (error) {
        console.error('Search helpers error:', error);
        res.status(500).json({
            success: false,
            message: '搜尋失敗',
            error: error instanceof Error ? error.message : '未知錯誤'
        });
    }
});
// 獲取推薦外傭
router.get('/featured', auth_1.authenticateToken, async (req, res) => {
    try {
        const limit = Math.min(parseInt(req.query.limit) || 10, 20);
        const featuredHelpers = await SearchService_1.SearchService.getFeaturedHelpers(limit);
        res.json({
            success: true,
            data: {
                results: featuredHelpers,
                total: featuredHelpers.length,
                page: 1,
                limit,
                totalPages: 1
            }
        });
    }
    catch (error) {
        console.error('Get featured helpers error:', error);
        res.status(500).json({
            success: false,
            message: '載入推薦外傭失敗',
            error: error instanceof Error ? error.message : '未知錯誤'
        });
    }
});
// 獲取搜尋建議
router.get('/suggestions', auth_1.authenticateToken, async (req, res) => {
    try {
        const query = req.query.q;
        if (!query || query.trim().length === 0) {
            return res.json({
                success: true,
                data: []
            });
        }
        const suggestions = await SearchService_1.SearchService.getSearchSuggestions(query.trim());
        res.json({
            success: true,
            data: suggestions
        });
    }
    catch (error) {
        console.error('Get search suggestions error:', error);
        res.status(500).json({
            success: false,
            message: '載入搜尋建議失敗',
            error: error instanceof Error ? error.message : '未知錯誤'
        });
    }
});
// 獲取篩選選項
router.get('/filters', auth_1.authenticateToken, async (req, res) => {
    try {
        const filterOptions = await SearchService_1.SearchService.getFilterOptions();
        res.json({
            success: true,
            data: filterOptions
        });
    }
    catch (error) {
        console.error('Get filter options error:', error);
        res.status(500).json({
            success: false,
            message: '載入篩選選項失敗',
            error: error instanceof Error ? error.message : '未知錯誤'
        });
    }
});
// 獲取單個外傭詳細資料
router.get('/helper/:helperId', auth_1.authenticateToken, async (req, res) => {
    try {
        const { helperId } = req.params;
        // 調用 HelperProfileModel.findByUserId 獲取詳細資料
        const { HelperProfileModel } = await Promise.resolve().then(() => __importStar(require('../models/HelperProfile')));
        const helper = await HelperProfileModel.findByUserId(helperId);
        if (!helper) {
            return res.status(404).json({
                success: false,
                message: '找不到該外傭資料'
            });
        }
        res.json({
            success: true,
            data: helper
        });
    }
    catch (error) {
        console.error('Get helper profile error:', error);
        res.status(500).json({
            success: false,
            message: '載入外傭資料失敗',
            error: error instanceof Error ? error.message : '未知錯誤'
        });
    }
});
exports.default = router;
//# sourceMappingURL=search.js.map