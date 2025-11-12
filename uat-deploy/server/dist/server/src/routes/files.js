"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const path_1 = __importDefault(require("path"));
const FileUploadService_1 = require("../services/FileUploadService");
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// 照片上傳路由
router.post('/photos', auth_1.authenticateToken, (req, res) => {
    const upload = FileUploadService_1.fileUploadService.getMulterConfig('photo');
    upload.array('photos', 10)(req, res, async (err) => {
        if (err) {
            return res.status(400).json({
                success: false,
                message: '照片上傳失敗',
                error: err.message
            });
        }
        try {
            const files = req.files;
            if (!files || files.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: '請選擇要上傳的照片'
                });
            }
            // 處理照片（調整尺寸、壓縮）
            const processedFiles = await FileUploadService_1.fileUploadService.processMultiplePhotos(files, {
                maxWidth: 1920,
                maxHeight: 1080,
                quality: 85,
                format: 'jpeg'
            });
            res.json({
                success: true,
                message: `成功上傳 ${processedFiles.length} 張照片`,
                data: {
                    files: processedFiles,
                    count: processedFiles.length
                }
            });
        }
        catch (error) {
            console.error('照片處理錯誤:', error);
            res.status(500).json({
                success: false,
                message: '照片處理失敗',
                error: error instanceof Error ? error.message : '未知錯誤'
            });
        }
    });
});
// 文件上傳路由
router.post('/documents', auth_1.authenticateToken, (req, res) => {
    const upload = FileUploadService_1.fileUploadService.getMulterConfig('document');
    upload.single('document')(req, res, async (err) => {
        if (err) {
            return res.status(400).json({
                success: false,
                message: '文件上傳失敗',
                error: err.message
            });
        }
        try {
            const file = req.file;
            if (!file) {
                return res.status(400).json({
                    success: false,
                    message: '請選擇要上傳的文件'
                });
            }
            const uploadedFile = {
                id: require('crypto').randomUUID(),
                originalName: file.originalname,
                filename: file.filename,
                path: file.path,
                size: file.size,
                mimetype: file.mimetype,
                url: FileUploadService_1.fileUploadService.getFileUrl(file.filename, 'document')
            };
            res.json({
                success: true,
                message: '文件上傳成功',
                data: uploadedFile
            });
        }
        catch (error) {
            console.error('文件上傳錯誤:', error);
            res.status(500).json({
                success: false,
                message: '文件上傳失敗',
                error: error instanceof Error ? error.message : '未知錯誤'
            });
        }
    });
});
// 檔案服務路由 - 提供照片
router.get('/photo/:filename', (req, res) => {
    const { filename } = req.params;
    const filePath = path_1.default.join(process.env.UPLOAD_DIR || 'uploads', 'photos', filename);
    res.sendFile(path_1.default.resolve(filePath), (err) => {
        if (err) {
            res.status(404).json({
                success: false,
                message: '照片不存在'
            });
        }
    });
});
// 檔案服務路由 - 提供文件
router.get('/document/:filename', (req, res) => {
    const { filename } = req.params;
    const filePath = path_1.default.join(process.env.UPLOAD_DIR || 'uploads', 'documents', filename);
    res.sendFile(path_1.default.resolve(filePath), (err) => {
        if (err) {
            res.status(404).json({
                success: false,
                message: '文件不存在'
            });
        }
    });
});
// 刪除照片
router.delete('/photo/:filename', auth_1.authenticateToken, async (req, res) => {
    try {
        const { filename } = req.params;
        const filePath = path_1.default.join(process.env.UPLOAD_DIR || 'uploads', 'photos', filename);
        await FileUploadService_1.fileUploadService.deleteFile(filePath);
        res.json({
            success: true,
            message: '照片刪除成功'
        });
    }
    catch (error) {
        console.error('刪除照片錯誤:', error);
        res.status(500).json({
            success: false,
            message: '刪除照片失敗',
            error: error instanceof Error ? error.message : '未知錯誤'
        });
    }
});
// 刪除文件
router.delete('/document/:filename', auth_1.authenticateToken, async (req, res) => {
    try {
        const { filename } = req.params;
        const filePath = path_1.default.join(process.env.UPLOAD_DIR || 'uploads', 'documents', filename);
        await FileUploadService_1.fileUploadService.deleteFile(filePath);
        res.json({
            success: true,
            message: '文件刪除成功'
        });
    }
    catch (error) {
        console.error('刪除文件錯誤:', error);
        res.status(500).json({
            success: false,
            message: '刪除文件失敗',
            error: error instanceof Error ? error.message : '未知錯誤'
        });
    }
});
// 生成縮圖
router.post('/thumbnail/:filename', auth_1.authenticateToken, async (req, res) => {
    try {
        const { filename } = req.params;
        const { width = 300, height = 300 } = req.body;
        const filePath = path_1.default.join(process.env.UPLOAD_DIR || 'uploads', 'photos', filename);
        const thumbnailPath = await FileUploadService_1.fileUploadService.generateThumbnail(filePath, width, height);
        res.json({
            success: true,
            message: '縮圖生成成功',
            data: {
                thumbnailUrl: FileUploadService_1.fileUploadService.getFileUrl(path_1.default.basename(thumbnailPath), 'photo')
            }
        });
    }
    catch (error) {
        console.error('生成縮圖錯誤:', error);
        res.status(500).json({
            success: false,
            message: '生成縮圖失敗',
            error: error instanceof Error ? error.message : '未知錯誤'
        });
    }
});
exports.default = router;
//# sourceMappingURL=files.js.map