"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const path_1 = __importDefault(require("path"));
const OCRService_1 = require("../services/OCRService");
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// OCR 文件處理路由
router.post('/process', auth_1.authenticateToken, async (req, res) => {
    try {
        const { filename, documentType } = req.body;
        if (!filename || !documentType) {
            return res.status(400).json({
                success: false,
                message: '缺少必要參數'
            });
        }
        const supportedTypes = OCRService_1.ocrService.getSupportedDocumentTypes().map(type => type.type);
        if (!supportedTypes.includes(documentType)) {
            return res.status(400).json({
                success: false,
                message: '不支援的文件類型',
                supportedTypes
            });
        }
        // 構建檔案路徑
        const filePath = path_1.default.join(process.env.UPLOAD_DIR || 'uploads', 'documents', filename);
        // 處理 OCR
        const result = await OCRService_1.ocrService.processDocument(filePath, documentType);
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
        }
        else {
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
    }
    catch (error) {
        console.error('OCR 處理錯誤:', error);
        res.status(500).json({
            success: false,
            message: 'OCR 處理失敗',
            error: error instanceof Error ? error.message : '未知錯誤'
        });
    }
});
// 批量 OCR 處理
router.post('/batch-process', auth_1.authenticateToken, async (req, res) => {
    try {
        const { filenames, documentType } = req.body;
        if (!filenames || !Array.isArray(filenames) || !documentType) {
            return res.status(400).json({
                success: false,
                message: '缺少必要參數'
            });
        }
        const supportedTypes = OCRService_1.ocrService.getSupportedDocumentTypes().map(type => type.type);
        if (!supportedTypes.includes(documentType)) {
            return res.status(400).json({
                success: false,
                message: '不支援的文件類型',
                supportedTypes
            });
        }
        // 構建檔案路徑列表
        const filePaths = filenames.map((filename) => path_1.default.join(process.env.UPLOAD_DIR || 'uploads', 'documents', filename));
        // 批量處理 OCR
        const results = await OCRService_1.ocrService.batchProcessDocuments(filePaths, documentType);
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
    }
    catch (error) {
        console.error('批量 OCR 處理錯誤:', error);
        res.status(500).json({
            success: false,
            message: '批量 OCR 處理失敗',
            error: error instanceof Error ? error.message : '未知錯誤'
        });
    }
});
// 重新處理 OCR
router.post('/reprocess', auth_1.authenticateToken, async (req, res) => {
    try {
        const { filename, documentType } = req.body;
        if (!filename || !documentType) {
            return res.status(400).json({
                success: false,
                message: '缺少必要參數'
            });
        }
        const filePath = path_1.default.join(process.env.UPLOAD_DIR || 'uploads', 'documents', filename);
        // 重新處理 OCR
        const result = await OCRService_1.ocrService.processDocument(filePath, documentType);
        res.json({
            success: result.success,
            message: result.success ? 'OCR 重新處理成功' : result.message,
            data: {
                ocrResult: result.ocrResult,
                verificationStatus: result.verificationStatus,
                confidence: result.confidence
            }
        });
    }
    catch (error) {
        console.error('OCR 重新處理錯誤:', error);
        res.status(500).json({
            success: false,
            message: 'OCR 重新處理失敗',
            error: error instanceof Error ? error.message : '未知錯誤'
        });
    }
});
// 獲取 OCR 支援的文件類型
router.get('/supported-types', (req, res) => {
    const documentTypes = OCRService_1.ocrService.getSupportedDocumentTypes();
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
router.get('/admin/review-queue', auth_1.authenticateToken, async (req, res) => {
    try {
        const { priority, documentType, page = 1, limit = 20 } = req.query;
        const result = await OCRService_1.ocrService.getDocumentsForReview(priority, documentType);
        res.json({
            success: true,
            message: '獲取審核佇列成功',
            data: {
                documents: result.documents,
                total: result.total,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(result.total / parseInt(limit))
            }
        });
    }
    catch (error) {
        console.error('獲取審核佇列錯誤:', error);
        res.status(500).json({
            success: false,
            message: '獲取審核佇列失敗'
        });
    }
});
// 提交管理員審核結果
router.post('/admin/submit-review', auth_1.authenticateToken, async (req, res) => {
    try {
        const { documentId, reviewStatus, reviewNotes, confidenceOverride } = req.body;
        const reviewerId = req.user?.id;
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
        const result = await OCRService_1.ocrService.submitAdminReview(reviewData);
        if (result.success) {
            res.json({
                success: true,
                message: result.message,
                data: { reviewData }
            });
        }
        else {
            res.status(400).json({
                success: false,
                message: result.message
            });
        }
    }
    catch (error) {
        console.error('提交審核結果錯誤:', error);
        res.status(500).json({
            success: false,
            message: '提交審核結果失敗'
        });
    }
});
// 獲取審核統計資訊
router.get('/admin/review-stats', auth_1.authenticateToken, async (req, res) => {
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
    }
    catch (error) {
        console.error('獲取審核統計錯誤:', error);
        res.status(500).json({
            success: false,
            message: '獲取審核統計失敗'
        });
    }
});
// OCR 統計資訊
router.get('/stats', auth_1.authenticateToken, async (req, res) => {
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
    }
    catch (error) {
        console.error('獲取 OCR 統計錯誤:', error);
        res.status(500).json({
            success: false,
            message: '獲取統計資訊失敗'
        });
    }
});
exports.default = router;
//# sourceMappingURL=ocr.js.map