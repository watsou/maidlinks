import express from 'express';
import { SearchService } from '../services/SearchService';
import { validate, searchCriteriaSchema } from '../utils/validation';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();

// 搜尋外傭
router.get('/helpers', authenticateToken, async (req: any, res: any) => {
  try {
    // 解析查詢參數
    const criteria: any = {};
    
    if (req.query.name) {
      criteria.name = req.query.name as string;
    }
    
    if (req.query.nationality) {
      criteria.nationality = Array.isArray(req.query.nationality) 
        ? req.query.nationality as string[]
        : [req.query.nationality as string];
    }
    
    if (req.query.minAge && req.query.maxAge) {
      criteria.ageRange = {
        min: parseInt(req.query.minAge as string),
        max: parseInt(req.query.maxAge as string)
      };
    }
    
    if (req.query.experienceLevel) {
      criteria.experienceLevel = req.query.experienceLevel as string;
    }
    
    if (req.query.skills) {
      criteria.skills = Array.isArray(req.query.skills)
        ? req.query.skills as string[]
        : [req.query.skills as string];
    }
    
    if (req.query.languages) {
      criteria.languages = Array.isArray(req.query.languages)
        ? req.query.languages as string[]
        : [req.query.languages as string];
    }
    
    if (req.query.minReplyRate) {
      criteria.minReplyRate = parseFloat(req.query.minReplyRate as string);
    }
    
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
    const sortBy = req.query.sortBy as string || 'relevance';

    // 驗證搜尋條件
    const validatedCriteria = validate(searchCriteriaSchema, criteria);

    // 執行搜尋
    const searchResults = await SearchService.searchHelpers({
      ...validatedCriteria,
      page,
      limit,
      sortBy
    });

    res.json({
      success: true,
      data: searchResults
    });

  } catch (error: any) {
    console.error('Search helpers error:', error);
    res.status(500).json({
      success: false,
      message: '搜尋失敗',
      error: error instanceof Error ? error.message : '未知錯誤'
    });
  }
});

// 獲取推薦外傭
router.get('/featured', authenticateToken, async (req: any, res: any) => {
  try {
    const limit = Math.min(parseInt(req.query.limit as string) || 10, 20);
    
    const featuredHelpers = await SearchService.getFeaturedHelpers(limit);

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

  } catch (error: any) {
    console.error('Get featured helpers error:', error);
    res.status(500).json({
      success: false,
      message: '載入推薦外傭失敗',
      error: error instanceof Error ? error.message : '未知錯誤'
    });
  }
});

// 獲取搜尋建議
router.get('/suggestions', authenticateToken, async (req: any, res: any) => {
  try {
    const query = req.query.q as string;
    
    if (!query || query.trim().length === 0) {
      return res.json({
        success: true,
        data: []
      });
    }

    const suggestions = await SearchService.getSearchSuggestions(query.trim());

    res.json({
      success: true,
      data: suggestions
    });

  } catch (error: any) {
    console.error('Get search suggestions error:', error);
    res.status(500).json({
      success: false,
      message: '載入搜尋建議失敗',
      error: error instanceof Error ? error.message : '未知錯誤'
    });
  }
});

// 獲取篩選選項
router.get('/filters', authenticateToken, async (req: any, res: any) => {
  try {
    const filterOptions = await SearchService.getFilterOptions();

    res.json({
      success: true,
      data: filterOptions
    });

  } catch (error: any) {
    console.error('Get filter options error:', error);
    res.status(500).json({
      success: false,
      message: '載入篩選選項失敗',
      error: error instanceof Error ? error.message : '未知錯誤'
    });
  }
});

// 獲取單個外傭詳細資料
router.get('/helper/:helperId', authenticateToken, async (req: any, res: any) => {
  try {
    const { helperId } = req.params;
    
    // 調用 HelperProfileModel.findByUserId 獲取詳細資料
    const { HelperProfileModel } = await import('../models/HelperProfile');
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

  } catch (error: any) {
    console.error('Get helper profile error:', error);
    res.status(500).json({
      success: false,
      message: '載入外傭資料失敗',
      error: error instanceof Error ? error.message : '未知錯誤'
    });
  }
});

export default router;