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
exports.fileManagementService = exports.FileManagementService = void 0;
const CloudStorageService_1 = require("./CloudStorageService");
const path_1 = __importDefault(require("path"));
class FileManagementService {
    constructor() {
        this.fileRecords = new Map();
        this.permissions = new Map();
    }
    async uploadFile(userId, filePath, originalName, type, isPublic = false, metadata) {
        try {
            // 生成儲存鍵值
            const storageKey = CloudStorageService_1.cloudStorageService.generateStorageKey(userId, type, originalName);
            // 獲取檔案資訊
            const stats = await Promise.resolve().then(() => __importStar(require('fs/promises'))).then(fs => fs.stat(filePath));
            const contentType = this.getContentType(originalName);
            // 上傳到雲端儲存
            const uploadResult = await CloudStorageService_1.cloudStorageService.uploadFile(filePath, storageKey, contentType, isPublic);
            if (!uploadResult.success) {
                return {
                    success: false,
                    error: uploadResult.error || '上傳失敗'
                };
            }
            // 創建檔案記錄
            const fileRecord = {
                id: this.generateFileId(),
                userId,
                type,
                originalName,
                filename: path_1.default.basename(storageKey),
                storageKey,
                size: stats.size,
                contentType,
                url: uploadResult.url,
                isPublic,
                uploadedAt: new Date(),
                metadata
            };
            // 儲存檔案記錄
            this.fileRecords.set(fileRecord.id, fileRecord);
            // 設定檔案擁有者權限
            this.grantPermission(userId, fileRecord.id, 'delete', userId);
            return {
                success: true,
                fileRecord
            };
        }
        catch (error) {
            console.error('檔案上傳錯誤:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : '上傳失敗'
            };
        }
    }
    async deleteFile(fileId, requestUserId) {
        try {
            const fileRecord = this.fileRecords.get(fileId);
            if (!fileRecord) {
                return {
                    success: false,
                    error: '檔案不存在'
                };
            }
            // 檢查刪除權限
            if (!this.hasPermission(requestUserId, fileId, 'delete')) {
                return {
                    success: false,
                    error: '沒有刪除權限'
                };
            }
            // 從雲端儲存刪除
            const deleted = await CloudStorageService_1.cloudStorageService.deleteFile(fileRecord.storageKey);
            if (!deleted) {
                return {
                    success: false,
                    error: '雲端儲存刪除失敗'
                };
            }
            // 刪除檔案記錄和權限
            this.fileRecords.delete(fileId);
            this.permissions.delete(fileId);
            return { success: true };
        }
        catch (error) {
            console.error('檔案刪除錯誤:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : '刪除失敗'
            };
        }
    }
    async getFile(fileId, requestUserId) {
        const fileRecord = this.fileRecords.get(fileId);
        if (!fileRecord) {
            return null;
        }
        // 檢查讀取權限
        if (!fileRecord.isPublic && !this.hasPermission(requestUserId, fileId, 'read')) {
            return null;
        }
        return fileRecord;
    }
    async getUserFiles(userId, type, limit = 100) {
        const userFiles = [];
        for (const fileRecord of this.fileRecords.values()) {
            if (fileRecord.userId === userId) {
                if (!type || fileRecord.type === type) {
                    userFiles.push(fileRecord);
                }
            }
            if (userFiles.length >= limit) {
                break;
            }
        }
        // 按上傳時間排序（最新的在前）
        return userFiles.sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime());
    }
    async generateAccessUrl(fileId, requestUserId, expiresIn = 3600) {
        const fileRecord = this.fileRecords.get(fileId);
        if (!fileRecord) {
            return null;
        }
        // 檢查讀取權限
        if (!fileRecord.isPublic && !this.hasPermission(requestUserId, fileId, 'read')) {
            return null;
        }
        // 如果是公開檔案，直接返回 URL
        if (fileRecord.isPublic) {
            return fileRecord.url;
        }
        // 生成簽名 URL
        return await CloudStorageService_1.cloudStorageService.generateSignedUrl(fileRecord.storageKey, expiresIn);
    }
    grantPermission(userId, fileId, permission, grantedBy, expiresAt) {
        if (!this.permissions.has(fileId)) {
            this.permissions.set(fileId, []);
        }
        const filePermissions = this.permissions.get(fileId);
        // 檢查是否已存在相同權限
        const existingIndex = filePermissions.findIndex(p => p.userId === userId && p.permission === permission);
        const newPermission = {
            userId,
            fileId,
            permission,
            grantedBy,
            grantedAt: new Date(),
            expiresAt
        };
        if (existingIndex >= 0) {
            filePermissions[existingIndex] = newPermission;
        }
        else {
            filePermissions.push(newPermission);
        }
    }
    revokePermission(userId, fileId, permission) {
        const filePermissions = this.permissions.get(fileId);
        if (!filePermissions) {
            return;
        }
        if (permission) {
            // 撤銷特定權限
            const index = filePermissions.findIndex(p => p.userId === userId && p.permission === permission);
            if (index >= 0) {
                filePermissions.splice(index, 1);
            }
        }
        else {
            // 撤銷所有權限
            const filtered = filePermissions.filter(p => p.userId !== userId);
            this.permissions.set(fileId, filtered);
        }
    }
    hasPermission(userId, fileId, permission) {
        const fileRecord = this.fileRecords.get(fileId);
        if (!fileRecord) {
            return false;
        }
        // 檔案擁有者擁有所有權限
        if (fileRecord.userId === userId) {
            return true;
        }
        // 檢查明確授予的權限
        const filePermissions = this.permissions.get(fileId);
        if (!filePermissions) {
            return false;
        }
        const userPermission = filePermissions.find(p => p.userId === userId && p.permission === permission);
        if (!userPermission) {
            return false;
        }
        // 檢查權限是否過期
        if (userPermission.expiresAt && userPermission.expiresAt < new Date()) {
            return false;
        }
        return true;
    }
    async updateFileMetadata(fileId, requestUserId, metadata) {
        const fileRecord = this.fileRecords.get(fileId);
        if (!fileRecord) {
            return {
                success: false,
                error: '檔案不存在'
            };
        }
        // 檢查寫入權限
        if (!this.hasPermission(requestUserId, fileId, 'write')) {
            return {
                success: false,
                error: '沒有修改權限'
            };
        }
        // 更新元資料
        fileRecord.metadata = { ...fileRecord.metadata, ...metadata };
        this.fileRecords.set(fileId, fileRecord);
        return { success: true };
    }
    async getFileStats(userId) {
        let files;
        if (userId) {
            files = await this.getUserFiles(userId);
        }
        else {
            files = Array.from(this.fileRecords.values());
        }
        const stats = {
            totalFiles: files.length,
            totalSize: files.reduce((sum, file) => sum + file.size, 0),
            byType: {},
            byUser: userId ? undefined : {}
        };
        files.forEach(file => {
            // 按類型統計
            if (!stats.byType[file.type]) {
                stats.byType[file.type] = { count: 0, size: 0 };
            }
            stats.byType[file.type].count++;
            stats.byType[file.type].size += file.size;
            // 按用戶統計（如果不是查詢特定用戶）
            if (!userId && stats.byUser) {
                if (!stats.byUser[file.userId]) {
                    stats.byUser[file.userId] = { count: 0, size: 0 };
                }
                stats.byUser[file.userId].count++;
                stats.byUser[file.userId].size += file.size;
            }
        });
        return stats;
    }
    generateFileId() {
        return 'file_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }
    getContentType(filename) {
        const ext = path_1.default.extname(filename).toLowerCase();
        const mimeTypes = {
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.png': 'image/png',
            '.webp': 'image/webp',
            '.pdf': 'application/pdf',
            '.txt': 'text/plain',
            '.json': 'application/json'
        };
        return mimeTypes[ext] || 'application/octet-stream';
    }
    async cleanupExpiredPermissions() {
        let cleanedCount = 0;
        const now = new Date();
        for (const [fileId, permissions] of this.permissions.entries()) {
            const validPermissions = permissions.filter(p => {
                if (p.expiresAt && p.expiresAt < now) {
                    cleanedCount++;
                    return false;
                }
                return true;
            });
            this.permissions.set(fileId, validPermissions);
        }
        return cleanedCount;
    }
    async migrateToCloudStorage(fileId) {
        const fileRecord = this.fileRecords.get(fileId);
        if (!fileRecord) {
            return {
                success: false,
                error: '檔案不存在'
            };
        }
        try {
            // 這裡可以實現從本地儲存遷移到雲端儲存的邏輯
            // 目前只是示例
            console.log(`遷移檔案 ${fileId} 到雲端儲存`);
            return { success: true };
        }
        catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : '遷移失敗'
            };
        }
    }
}
exports.FileManagementService = FileManagementService;
exports.fileManagementService = new FileManagementService();
//# sourceMappingURL=FileManagementService.js.map