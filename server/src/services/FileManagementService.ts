import { cloudStorageService, UploadResult } from './CloudStorageService';
import path from 'path';

export interface FileRecord {
  id: string;
  userId: string;
  type: 'photo' | 'document';
  originalName: string;
  filename: string;
  storageKey: string;
  size: number;
  contentType: string;
  url: string;
  isPublic: boolean;
  uploadedAt: Date;
  metadata?: {
    width?: number;
    height?: number;
    ocrData?: any;
    verificationStatus?: string;
  };
}

export interface AccessPermission {
  userId: string;
  fileId: string;
  permission: 'read' | 'write' | 'delete';
  grantedBy: string;
  grantedAt: Date;
  expiresAt?: Date;
}

export class FileManagementService {
  private fileRecords: Map<string, FileRecord> = new Map();
  private permissions: Map<string, AccessPermission[]> = new Map();

  public async uploadFile(
    userId: string,
    filePath: string,
    originalName: string,
    type: 'photo' | 'document',
    isPublic: boolean = false,
    metadata?: any
  ): Promise<{ success: boolean; fileRecord?: FileRecord; error?: string }> {
    try {
      // 生成儲存鍵值
      const storageKey = cloudStorageService.generateStorageKey(userId, type, originalName);
      
      // 獲取檔案資訊
      const stats = await import('fs/promises').then(fs => fs.stat(filePath));
      const contentType = this.getContentType(originalName);

      // 上傳到雲端儲存
      const uploadResult: UploadResult = await cloudStorageService.uploadFile(
        filePath,
        storageKey,
        contentType,
        isPublic
      );

      if (!uploadResult.success) {
        return {
          success: false,
          error: uploadResult.error || '上傳失敗'
        };
      }

      // 創建檔案記錄
      const fileRecord: FileRecord = {
        id: this.generateFileId(),
        userId,
        type,
        originalName,
        filename: path.basename(storageKey),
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

    } catch (error: any) {
      console.error('檔案上傳錯誤:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : '上傳失敗'
      };
    }
  }

  public async deleteFile(fileId: string, requestUserId: string): Promise<{ success: boolean; error?: string }> {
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
      const deleted = await cloudStorageService.deleteFile(fileRecord.storageKey);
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

    } catch (error: any) {
      console.error('檔案刪除錯誤:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : '刪除失敗'
      };
    }
  }

  public async getFile(fileId: string, requestUserId: string): Promise<FileRecord | null> {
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

  public async getUserFiles(
    userId: string, 
    type?: 'photo' | 'document',
    limit: number = 100
  ): Promise<FileRecord[]> {
    const userFiles: FileRecord[] = [];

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

  public async generateAccessUrl(
    fileId: string, 
    requestUserId: string, 
    expiresIn: number = 3600
  ): Promise<string | null> {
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
    return await cloudStorageService.generateSignedUrl(fileRecord.storageKey, expiresIn);
  }

  public grantPermission(
    userId: string,
    fileId: string,
    permission: 'read' | 'write' | 'delete',
    grantedBy: string,
    expiresAt?: Date
  ): void {
    if (!this.permissions.has(fileId)) {
      this.permissions.set(fileId, []);
    }

    const filePermissions = this.permissions.get(fileId)!;
    
    // 檢查是否已存在相同權限
    const existingIndex = filePermissions.findIndex(
      p => p.userId === userId && p.permission === permission
    );

    const newPermission: AccessPermission = {
      userId,
      fileId,
      permission,
      grantedBy,
      grantedAt: new Date(),
      expiresAt
    };

    if (existingIndex >= 0) {
      filePermissions[existingIndex] = newPermission;
    } else {
      filePermissions.push(newPermission);
    }
  }

  public revokePermission(userId: string, fileId: string, permission?: 'read' | 'write' | 'delete'): void {
    const filePermissions = this.permissions.get(fileId);
    if (!filePermissions) {
      return;
    }

    if (permission) {
      // 撤銷特定權限
      const index = filePermissions.findIndex(
        p => p.userId === userId && p.permission === permission
      );
      if (index >= 0) {
        filePermissions.splice(index, 1);
      }
    } else {
      // 撤銷所有權限
      const filtered = filePermissions.filter(p => p.userId !== userId);
      this.permissions.set(fileId, filtered);
    }
  }

  public hasPermission(userId: string, fileId: string, permission: 'read' | 'write' | 'delete'): boolean {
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

    const userPermission = filePermissions.find(
      p => p.userId === userId && p.permission === permission
    );

    if (!userPermission) {
      return false;
    }

    // 檢查權限是否過期
    if (userPermission.expiresAt && userPermission.expiresAt < new Date()) {
      return false;
    }

    return true;
  }

  public async updateFileMetadata(
    fileId: string,
    requestUserId: string,
    metadata: any
  ): Promise<{ success: boolean; error?: string }> {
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

  public async getFileStats(userId?: string): Promise<{
    totalFiles: number;
    totalSize: number;
    byType: { [key: string]: { count: number; size: number } };
    byUser?: { [key: string]: { count: number; size: number } };
  }> {
    let files: FileRecord[];

    if (userId) {
      files = await this.getUserFiles(userId);
    } else {
      files = Array.from(this.fileRecords.values());
    }

    const stats = {
      totalFiles: files.length,
      totalSize: files.reduce((sum, file) => sum + file.size, 0),
      byType: {} as { [key: string]: { count: number; size: number } },
      byUser: userId ? undefined : {} as { [key: string]: { count: number; size: number } }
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

  private generateFileId(): string {
    return 'file_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  private getContentType(filename: string): string {
    const ext = path.extname(filename).toLowerCase();
    const mimeTypes: { [key: string]: string } = {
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

  public async cleanupExpiredPermissions(): Promise<number> {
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

  public async migrateToCloudStorage(fileId: string): Promise<{ success: boolean; error?: string }> {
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
    } catch (error: any) {
      return {
        success: false,
        error: error instanceof Error ? error.message : '遷移失敗'
      };
    }
  }
}

export const fileManagementService = new FileManagementService();