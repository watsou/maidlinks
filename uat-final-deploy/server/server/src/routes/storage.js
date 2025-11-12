"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const FileManagementService_1 = require("../services/FileManagementService");
const CloudStorageService_1 = require("../services/CloudStorageService");
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
// 獲取檔案（帶權限檢查）
router.get('/:fileId', auth_1.authenticateToken, async (req, res) => {
    try {
        const { fileId } = req.params;
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({
                success: false,
                message: '未授權'
            });
        }
        const fileRecord = await FileManagementService_1.fileManagementService.getFile(fileId, userId);
        if (!fileRecord) {
            return res.status(404).json({
                success: false,
                message: '檔案不存在或無權限存取'
            });
        }
        // 生成存取 URL
        const accessUrl = await FileManagementService_1.fileManagementService.generateAccessUrl(fileId, userId, 3600);
        if (!accessUrl) {
            return res.status(403).json({
                success: false,
                message: '無法生成存取 URL'
            });
        }
        res.json({
            success: true,
            data: {
                ...fileRecord,
                accessUrl
            }
        });
    }
    catch (error) {
        console.error('獲取檔案錯誤:', error);
        res.status(500).json({
            success: false,
            message: '獲取檔案失敗'
        });
    }
});
// 刪除檔案
router.delete('/:fileId', auth_1.authenticateToken, async (req, res) => {
    try {
        const { fileId } = req.params;
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({
                success: false,
                message: '未授權'
            });
        }
        const result = await FileManagementService_1.fileManagementService.deleteFile(fileId, userId);
        if (result.success) {
            res.json({
                success: true,
                message: '檔案刪除成功'
            });
        }
        else {
            res.status(400).json({
                success: false,
                message: result.error || '刪除失敗'
            });
        }
    }
    catch (error) {
        console.error('刪除檔案錯誤:', error);
        res.status(500).json({
            success: false,
            message: '刪除檔案失敗'
        });
    }
});
// 獲取用戶檔案列表
router.get('/user/:userId', auth_1.authenticateToken, async (req, res) => {
    try {
        const { userId } = req.params;
        const { type, limit = '100' } = req.query;
        const requestUserId = req.user?.id;
        if (!requestUserId) {
            return res.status(401).json({
                success: false,
                message: '未授權'
            });
        }
        // 只能查看自己的檔案，除非是管理員
        if (userId !== requestUserId) {
            return res.status(403).json({
                success: false,
                message: '無權限查看其他用戶檔案'
            });
        }
        const files = await FileManagementService_1.fileManagementService.getUserFiles(userId, type, parseInt(limit));
        res.json({
            success: true,
            data: {
                files,
                count: files.length
            }
        });
    }
    catch (error) {
        console.error('獲取用戶檔案錯誤:', error);
        res.status(500).json({
            success: false,
            message: '獲取檔案列表失敗'
        });
    }
});
// 更新檔案元資料
router.put('/:fileId/metadata', auth_1.authenticateToken, async (req, res) => {
    try {
        const { fileId } = req.params;
        const { metadata } = req.body;
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({
                success: false,
                message: '未授權'
            });
        }
        const result = await FileManagementService_1.fileManagementService.updateFileMetadata(fileId, userId, metadata);
        if (result.success) {
            res.json({
                success: true,
                message: '元資料更新成功'
            });
        }
        else {
            res.status(400).json({
                success: false,
                message: result.error || '更新失敗'
            });
        }
    }
    catch (error) {
        console.error('更新元資料錯誤:', error);
        res.status(500).json({
            success: false,
            message: '更新元資料失敗'
        });
    }
});
// 授予檔案權限
router.post('/:fileId/permissions', auth_1.authenticateToken, async (req, res) => {
    try {
        const { fileId } = req.params;
        const { userId: targetUserId, permission, expiresIn } = req.body;
        const grantedBy = req.user?.id;
        if (!grantedBy) {
            return res.status(401).json({
                success: false,
                message: '未授權'
            });
        }
        // 檢查是否有權限授予權限（檔案擁有者或有刪除權限）
        if (!FileManagementService_1.fileManagementService.hasPermission(grantedBy, fileId, 'delete')) {
            return res.status(403).json({
                success: false,
                message: '無權限授予檔案權限'
            });
        }
        const expiresAt = expiresIn ? new Date(Date.now() + expiresIn * 1000) : undefined;
        FileManagementService_1.fileManagementService.grantPermission(targetUserId, fileId, permission, grantedBy, expiresAt);
        res.json({
            success: true,
            message: '權限授予成功'
        });
    }
    catch (error) {
        console.error('授予權限錯誤:', error);
        res.status(500).json({
            success: false,
            message: '授予權限失敗'
        });
    }
});
// 撤銷檔案權限
router.delete('/:fileId/permissions/:userId', auth_1.authenticateToken, async (req, res) => {
    try {
        const { fileId, userId: targetUserId } = req.params;
        const { permission } = req.query;
        const requestUserId = req.user?.id;
        if (!requestUserId) {
            return res.status(401).json({
                success: false,
                message: '未授權'
            });
        }
        // 檢查是否有權限撤銷權限
        if (!FileManagementService_1.fileManagementService.hasPermission(requestUserId, fileId, 'delete')) {
            return res.status(403).json({
                success: false,
                message: '無權限撤銷檔案權限'
            });
        }
        FileManagementService_1.fileManagementService.revokePermission(targetUserId, fileId, permission);
        res.json({
            success: true,
            message: '權限撤銷成功'
        });
    }
    catch (error) {
        console.error('撤銷權限錯誤:', error);
        res.status(500).json({
            success: false,
            message: '撤銷權限失敗'
        });
    }
});
// 生成臨時存取 URL
router.post('/:fileId/access-url', auth_1.authenticateToken, async (req, res) => {
    try {
        const { fileId } = req.params;
        const { expiresIn = 3600 } = req.body;
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({
                success: false,
                message: '未授權'
            });
        }
        const accessUrl = await FileManagementService_1.fileManagementService.generateAccessUrl(fileId, userId, expiresIn);
        if (accessUrl) {
            res.json({
                success: true,
                data: {
                    accessUrl,
                    expiresIn,
                    expiresAt: new Date(Date.now() + expiresIn * 1000)
                }
            });
        }
        else {
            res.status(403).json({
                success: false,
                message: '無權限存取檔案'
            });
        }
    }
    catch (error) {
        console.error('生成存取 URL 錯誤:', error);
        res.status(500).json({
            success: false,
            message: '生成存取 URL 失敗'
        });
    }
});
// 獲取儲存統計
router.get('/stats/overview', auth_1.authenticateToken, async (req, res) => {
    try {
        const userId = req.user?.id;
        const { global } = req.query;
        if (!userId) {
            return res.status(401).json({
                success: false,
                message: '未授權'
            });
        }
        // 只有管理員可以查看全域統計
        const targetUserId = global === 'true' ? undefined : userId;
        const stats = await FileManagementService_1.fileManagementService.getFileStats(targetUserId);
        const cloudStats = await CloudStorageService_1.cloudStorageService.getStorageStats();
        res.json({
            success: true,
            data: {
                fileManagement: stats,
                cloudStorage: cloudStats,
                summary: {
                    totalFiles: stats.totalFiles,
                    totalSize: stats.totalSize,
                    averageFileSize: stats.totalFiles > 0 ? Math.round(stats.totalSize / stats.totalFiles) : 0,
                    storageProvider: process.env.STORAGE_PROVIDER || 'local'
                }
            }
        });
    }
    catch (error) {
        console.error('獲取儲存統計錯誤:', error);
        res.status(500).json({
            success: false,
            message: '獲取統計資訊失敗'
        });
    }
});
// 清理過期權限
router.post('/cleanup/permissions', auth_1.authenticateToken, async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({
                success: false,
                message: '未授權'
            });
        }
        // 這裡應該檢查管理員權限
        const cleanedCount = await FileManagementService_1.fileManagementService.cleanupExpiredPermissions();
        res.json({
            success: true,
            message: `清理完成，移除了 ${cleanedCount} 個過期權限`,
            data: {
                cleanedCount
            }
        });
    }
    catch (error) {
        console.error('清理權限錯誤:', error);
        res.status(500).json({
            success: false,
            message: '清理權限失敗'
        });
    }
});
// 檔案遷移（本地到雲端）
router.post('/:fileId/migrate', auth_1.authenticateToken, async (req, res) => {
    try {
        const { fileId } = req.params;
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({
                success: false,
                message: '未授權'
            });
        }
        // 檢查是否有權限遷移檔案
        if (!FileManagementService_1.fileManagementService.hasPermission(userId, fileId, 'write')) {
            return res.status(403).json({
                success: false,
                message: '無權限遷移檔案'
            });
        }
        const result = await FileManagementService_1.fileManagementService.migrateToCloudStorage(fileId);
        if (result.success) {
            res.json({
                success: true,
                message: '檔案遷移成功'
            });
        }
        else {
            res.status(400).json({
                success: false,
                message: result.error || '遷移失敗'
            });
        }
    }
    catch (error) {
        console.error('檔案遷移錯誤:', error);
        res.status(500).json({
            success: false,
            message: '檔案遷移失敗'
        });
    }
});
exports.default = router;
//# sourceMappingURL=storage.js.map