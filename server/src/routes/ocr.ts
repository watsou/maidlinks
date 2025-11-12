import express, { Request, Response } from 'express';
import path from 'path';
import { ocrService } from '../services/OCRService';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();

// OCR 文件處理路由
router.post('/process', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { filename, documentType } = req.body;

    if (!filename || !documentType) {
      return res.status(400).json({
        success: false,
        message: '缺少必要參數'
      });
    }

    const supportedTypes = ocrService.getSupportedDocumentTypes().map(type => type.type);
    if (!supportedTypes.includes(documentType)) {
      return res.status(400).json({
        success: false,
        message: '不支援的文件類型',
        supportedTypes
      });
    }

    // 構建檔案路徑
    const filePath = path.join(
      process.env.UPLOAD_DIR || 'uploads',
      'documents',
      filename
    );

    // 處理 OCR
    const result = await ocrService.processDocument(filePath, documentType);

    if (result.success) {
      res.json({
        success: true,
        message: 'OCR 處理成功',
        data: {
          ocrResult: result.ocrResult,
          verificationStatus: result.verificationStatus,
          confidence: result.confidence,
          priority: result.priority,
          adminReviewRequired: result.adminReviewRequired,
          reviewNotes: result.reviewNotes
        }
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.message,
        data: {
          verificationStatus: result.verificationStatus,
          confidence: result.confidence,
          priority: result.priority,
          adminReviewRequired: result.adminReviewRequired
        }
      });
    }

  } catch (error: any) {
    console.error('OCR 處理錯誤:', error);
    res.status(500).json({
      success: false,
      message: 'OCR 處理失敗',
      error: error instanceof Error ? error.message : '未知錯誤'
    });
  }
});

// 批量 OCR 處理
router.post('/batch-process', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { filenames, documentType } = req.body;

    if (!filenames || !Array.isArray(filenames) || !documentType) {
      return res.status(400).json({
        success: false,
        message: '缺少必要參數'
      });
    }

    const supportedTypes = ocrService.getSupportedDocumentTypes().map(type => type.type);
    if (!supportedTypes.includes(documentType)) {
      return res.status(400).json({
        success: false,
        message: '不支援的文件類型',
        supportedTypes
      });
    }

    // 構建檔案路徑列表
    const filePaths = filenames.map((filename: string) => 
      path.join(
        process.env.UPLOAD_DIR || 'uploads',
        'documents',
        filename
      )
    );

    // 批量處理 OCR
    const results = await ocrService.batchProcessDocuments(filePaths, documentType);

    const successCount = results.filter(r => r.success).length;
    const failureCount = results.length - successCount;

    res.json({
      success: true,
      message: `批量處理完成: ${successCount} 成功, ${failureCount} 失敗`,
      data: {
        results,
        summary: {
          total: results.length,
          success: successCount,
          failure: failureCount
        }
      }
    });

  } catch (error: any) {
    console.error('批量 OCR 處理錯誤:', error);
    res.status(500).json({
      success: false,
      message: '批量 OCR 處理失敗',
      error: error instanceof Error ? error.message : '未知錯誤'
    });
  }
});

// 重新處理 OCR
router.post('/reprocess', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { filename, documentType } = req.body;

    if (!filename || !documentType) {
      return res.status(400).json({
        success: false,
        message: '缺少必要參數'
      });
    }

    const filePath = path.join(
      process.env.UPLOAD_DIR || 'uploads',
      'documents',
      filename
    );

    // 重新處理 OCR
    const result = await ocrService.processDocument(filePath, documentType);

    res.json({
      success: result.success,
      message: result.success ? 'OCR 重新處理成功' : result.message,
      data: {
        ocrResult: result.ocrResult,
        verificationStatus: result.verificationStatus,
        confidence: result.confidence
      }
    });

  } catch (error: any) {
    console.error('OCR 重新處理錯誤:', error);
    res.status(500).json({
      success: false,
      message: 'OCR 重新處理失敗',
      error: error instanceof Error ? error.message : '未知錯誤'
    });
  }
});

// 獲取 OCR 支援的文件類型
router.get('/supported-types', (req: Request, res: Response) => {
  const documentTypes = ocrService.getSupportedDocumentTypes();
  
  res.json({
    success: true,
    data: {
      documentTypes,
      supportedFormats: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
      maxFileSize: '10MB',
      features: [
        '自動文字識別',
        '關鍵欄位提取',
        '文件有效性驗證',
        '信心度評估',
        '優先級管理',
        '管理員審核工作流程'
      ]
    }
  });
});

// 管理員審核相關路由
router.get('/admin/review-queue', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { priority, documentType, page = 1, limit = 20 } = req.query;

    const result = await ocrService.getDocumentsForReview(
      priority as string,
      documentType as string
    );

    res.json({
      success: true,
      message: '獲取審核佇列成功',
      data: {
        documents: result.documents,
        total: result.total,
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        totalPages: Math.ceil(result.total / parseInt(limit as string))
      }
    });

  } catch (error: any) {
    console.error('獲取審核佇列錯誤:', error);
    res.status(500).json({
      success: false,
      message: '獲取審核佇列失敗'
    });
  }
});

// 提交管理員審核結果
router.post('/admin/submit-review', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { documentId, reviewStatus, reviewNotes, confidenceOverride } = req.body;
    const reviewerId = (req as any).user?.id;

    if (!documentId || !reviewStatus || !reviewerId) {
      return res.status(400).json({
        success: false,
        message: '缺少必要參數'
      });
    }

    const validStatuses = ['approved', 'rejected', 'needs_resubmission'];
    if (!validStatuses.includes(reviewStatus)) {
      return res.status(400).json({
        success: false,
        message: '無效的審核狀態'
      });
    }

    const reviewData = {
      documentId,
      reviewerId,
      reviewStatus,
      reviewNotes: reviewNotes || '',
      reviewedAt: new Date(),
      confidenceOverride
    };

    const result = await ocrService.submitAdminReview(reviewData);

    if (result.success) {
      res.json({
        success: true,
        message: result.message,
        data: { reviewData }
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.message
      });
    }

  } catch (error: any) {
    console.error('提交審核結果錯誤:', error);
    res.status(500).json({
      success: false,
      message: '提交審核結果失敗'
    });
  }
});

// 獲取審核統計資訊
router.get('/admin/review-stats', authenticateToken, async (req: Request, res: Response) => {
  try {
    // 模擬審核統計資料
    const stats = {
      pendingReviews: {
        total: 45,
        urgent: 3,
        high: 12,
        medium: 18,
        low: 12
      },
      reviewedToday: 28,
      averageReviewTime: 5.2, // 分鐘
      reviewAccuracy: 0.94,
      documentTypeBreakdown: {
        passport: 15,
        work_permit: 12,
        medical_certificate: 8,
        police_clearance: 6,
        diploma: 4
      },
      reviewerPerformance: [
        {
          reviewerId: 'admin-001',
          reviewerName: 'Admin User 1',
          reviewsCompleted: 156,
          averageTime: 4.8,
          accuracy: 0.96
        },
        {
          reviewerId: 'admin-002',
          reviewerName: 'Admin User 2',
          reviewsCompleted: 142,
          averageTime: 5.5,
          accuracy: 0.92
        }
      ]
    };

    res.json({
      success: true,
      data: stats
    });

  } catch (error: any) {
    console.error('獲取審核統計錯誤:', error);
    res.status(500).json({
      success: false,
      message: '獲取審核統計失敗'
    });
  }
});

// OCR 統計資訊
router.get('/stats', authenticateToken, async (req: Request, res: Response) => {
  try {
    // 這裡可以從資料庫獲取統計資訊
    // 目前返回模擬資料
    const stats = {
      totalProcessed: 1250,
      successRate: 0.92,
      averageConfidence: 0.87,
      processingTime: {
        average: 2.3,
        min: 0.8,
        max: 5.2
      },
      documentTypes: {
        passport: 450,
        id_card: 380,
        work_permit: 320,
        certificate: 100
      },
      verificationStatus: {
        verified: 1150,
        pending: 75,
        rejected: 25
      }
    };

    res.json({
      success: true,
      data: stats
    });

  } catch (error: any) {
    console.error('獲取 OCR 統計錯誤:', error);
    res.status(500).json({
      success: false,
      message: '獲取統計資訊失敗'
    });
  }
});

export default router;