import express, { Request, Response } from 'express';
import { HelperProfileModel } from '../models/HelperProfile';
import { authenticateToken } from '../middleware/auth';
import { ApiResponse } from '@shared/types';
import { ValidationError } from '../utils/validation';

const router = express.Router();

// 建立或更新外傭個人資訊
router.post('/helper/personal-info', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: '未授權的請求'
      } as ApiResponse);
    }

    const { name, age, nationality, languages } = req.body;

    // 檢查是否已存在檔案
    const existingProfile = await HelperProfileModel.findByUserId(userId);
    
    let profile;
    if (existingProfile) {
      // 更新現有檔案
      profile = await HelperProfileModel.update(userId, {
        personalInfo: {
          name,
          age: parseInt(age),
          nationality,
          languages: Array.isArray(languages) ? languages : []
        }
      });
    } else {
      // 建立新檔案
      profile = await HelperProfileModel.create({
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
    } as ApiResponse);

  } catch (error: any) {
    console.error('儲存個人資訊時發生錯誤:', error);
    
    if (error instanceof ValidationError) {
      return res.status(400).json({
        success: false,
        error: (error as Error).message,
        data: error.errors
      } as ApiResponse);
    }

    res.status(500).json({
      success: false,
      error: '儲存個人資訊時發生錯誤'
    } as ApiResponse);
  }
});

// 獲取外傭個人資訊
router.get('/helper/personal-info', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: '未授權的請求'
      } as ApiResponse);
    }

    const profile = await HelperProfileModel.findByUserId(userId);
    
    if (!profile) {
      return res.json({
        success: true,
        data: null,
        message: '尚未建立個人檔案'
      } as ApiResponse);
    }

    res.json({
      success: true,
      data: profile,
      message: '成功獲取個人資訊'
    } as ApiResponse);

  } catch (error: any) {
    console.error('獲取個人資訊時發生錯誤:', error);
    res.status(500).json({
      success: false,
      error: '獲取個人資訊時發生錯誤'
    } as ApiResponse);
  }
});

// 更新工作經驗
router.post('/helper/work-experience', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: '未授權的請求'
      } as ApiResponse);
    }

    const { yearsOfExperience, skills, previousJobs } = req.body;

    const profile = await HelperProfileModel.update(userId, {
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
      } as ApiResponse);
    }

    res.json({
      success: true,
      data: profile,
      message: '工作經驗已成功更新'
    } as ApiResponse);

  } catch (error: any) {
    console.error('更新工作經驗時發生錯誤:', error);
    
    if (error instanceof ValidationError) {
      return res.status(400).json({
        success: false,
        error: (error as Error).message,
        data: error.errors
      } as ApiResponse);
    }

    res.status(500).json({
      success: false,
      error: '更新工作經驗時發生錯誤'
    } as ApiResponse);
  }
});

// 獲取檔案完整度
router.get('/helper/completeness', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: '未授權的請求'
      } as ApiResponse);
    }

    const profile = await HelperProfileModel.findByUserId(userId);
    
    if (!profile) {
      return res.json({
        success: true,
        data: { completeness: 0 },
        message: '尚未建立個人檔案'
      } as ApiResponse);
    }

    const completeness = HelperProfileModel.calculateProfileCompleteness(profile);

    res.json({
      success: true,
      data: { completeness },
      message: '成功計算檔案完整度'
    } as ApiResponse);

  } catch (error: any) {
    console.error('計算檔案完整度時發生錯誤:', error);
    res.status(500).json({
      success: false,
      error: '計算檔案完整度時發生錯誤'
    } as ApiResponse);
  }
});

export default router;