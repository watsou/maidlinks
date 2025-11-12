import AWS from 'aws-sdk';
import fs from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

export interface StorageConfig {
  provider: 'aws' | 'local';
  aws?: {
    accessKeyId: string;
    secretAccessKey: string;
    region: string;
    bucketName: string;
  };
  local?: {
    uploadDir: string;
    baseUrl: string;
  };
}

export interface UploadResult {
  success: boolean;
  url: string;
  key: string;
  size: number;
  contentType: string;
  error?: string;
}

export interface FileMetadata {
  key: string;
  size: number;
  contentType: string;
  lastModified: Date;
  etag?: string;
}

export class CloudStorageService {
  private config: StorageConfig;
  private s3Client?: AWS.S3;

  constructor(config?: StorageConfig) {
    this.config = config || this.getDefaultConfig();
    
    if (this.config.provider === 'aws' && this.config.aws) {
      this.initializeS3Client();
    }
  }

  private getDefaultConfig(): StorageConfig {
    const provider = (process.env.STORAGE_PROVIDER as 'aws' | 'local') || 'local';
    
    if (provider === 'aws') {
      return {
        provider: 'aws',
        aws: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
          region: process.env.AWS_REGION || 'ap-southeast-1',
          bucketName: process.env.AWS_S3_BUCKET || 'domestic-helper-platform'
        }
      };
    }

    return {
      provider: 'local',
      local: {
        uploadDir: process.env.UPLOAD_DIR || 'uploads',
        baseUrl: process.env.BASE_URL || 'http://localhost:5000'
      }
    };
  }

  private initializeS3Client(): void {
    if (!this.config.aws) {
      throw new Error('AWS 配置缺失');
    }

    AWS.config.update({
      accessKeyId: this.config.aws.accessKeyId,
      secretAccessKey: this.config.aws.secretAccessKey,
      region: this.config.aws.region
    });

    this.s3Client = new AWS.S3();
  }

  public async uploadFile(
    filePath: string,
    key: string,
    contentType: string,
    isPublic: boolean = false
  ): Promise<UploadResult> {
    try {
      if (this.config.provider === 'aws') {
        return await this.uploadToS3(filePath, key, contentType, isPublic);
      } else {
        return await this.uploadToLocal(filePath, key, contentType);
      }
    } catch (error: any) {
      console.error('檔案上傳錯誤:', error);
      return {
        success: false,
        url: '',
        key,
        size: 0,
        contentType,
        error: error instanceof Error ? error.message : '上傳失敗'
      };
    }
  }

  private async uploadToS3(
    filePath: string,
    key: string,
    contentType: string,
    isPublic: boolean
  ): Promise<UploadResult> {
    if (!this.s3Client || !this.config.aws) {
      throw new Error('S3 客戶端未初始化');
    }

    const fileBuffer = await fs.readFile(filePath);
    const fileSize = fileBuffer.length;

    const uploadParams: AWS.S3.PutObjectRequest = {
      Bucket: this.config.aws.bucketName,
      Key: key,
      Body: fileBuffer,
      ContentType: contentType,
      ACL: isPublic ? 'public-read' : 'private',
      Metadata: {
        'uploaded-at': new Date().toISOString(),
        'original-path': filePath
      }
    };

    const result = await this.s3Client.upload(uploadParams).promise();

    return {
      success: true,
      url: result.Location,
      key: result.Key,
      size: fileSize,
      contentType
    };
  }

  private async uploadToLocal(
    filePath: string,
    key: string,
    contentType: string
  ): Promise<UploadResult> {
    if (!this.config.local) {
      throw new Error('本地儲存配置缺失');
    }

    const targetPath = path.join(this.config.local.uploadDir, key);
    const targetDir = path.dirname(targetPath);

    // 確保目標目錄存在
    await fs.mkdir(targetDir, { recursive: true });

    // 複製檔案到目標位置
    await fs.copyFile(filePath, targetPath);

    const stats = await fs.stat(targetPath);
    const url = `${this.config.local.baseUrl}/api/files/storage/${key}`;

    return {
      success: true,
      url,
      key,
      size: stats.size,
      contentType
    };
  }

  public async deleteFile(key: string): Promise<boolean> {
    try {
      if (this.config.provider === 'aws') {
        return await this.deleteFromS3(key);
      } else {
        return await this.deleteFromLocal(key);
      }
    } catch (error: any) {
      console.error('檔案刪除錯誤:', error);
      return false;
    }
  }

  private async deleteFromS3(key: string): Promise<boolean> {
    if (!this.s3Client || !this.config.aws) {
      throw new Error('S3 客戶端未初始化');
    }

    const deleteParams: AWS.S3.DeleteObjectRequest = {
      Bucket: this.config.aws.bucketName,
      Key: key
    };

    await this.s3Client.deleteObject(deleteParams).promise();
    return true;
  }

  private async deleteFromLocal(key: string): Promise<boolean> {
    if (!this.config.local) {
      throw new Error('本地儲存配置缺失');
    }

    const filePath = path.join(this.config.local.uploadDir, key);
    
    try {
      await fs.unlink(filePath);
      return true;
    } catch (error: any) {
      // 檔案可能不存在
      return false;
    }
  }

  public async getFileMetadata(key: string): Promise<FileMetadata | null> {
    try {
      if (this.config.provider === 'aws') {
        return await this.getS3FileMetadata(key);
      } else {
        return await this.getLocalFileMetadata(key);
      }
    } catch (error: any) {
      console.error('獲取檔案資訊錯誤:', error);
      return null;
    }
  }

  private async getS3FileMetadata(key: string): Promise<FileMetadata | null> {
    if (!this.s3Client || !this.config.aws) {
      throw new Error('S3 客戶端未初始化');
    }

    const params: AWS.S3.HeadObjectRequest = {
      Bucket: this.config.aws.bucketName,
      Key: key
    };

    const result = await this.s3Client.headObject(params).promise();

    return {
      key,
      size: result.ContentLength || 0,
      contentType: result.ContentType || 'application/octet-stream',
      lastModified: result.LastModified || new Date(),
      etag: result.ETag
    };
  }

  private async getLocalFileMetadata(key: string): Promise<FileMetadata | null> {
    if (!this.config.local) {
      throw new Error('本地儲存配置缺失');
    }

    const filePath = path.join(this.config.local.uploadDir, key);
    
    try {
      const stats = await fs.stat(filePath);
      
      return {
        key,
        size: stats.size,
        contentType: this.getContentTypeFromExtension(path.extname(key)),
        lastModified: stats.mtime
      };
    } catch {
      return null;
    }
  }

  public async generateSignedUrl(key: string, expiresIn: number = 3600): Promise<string | null> {
    try {
      if (this.config.provider === 'aws') {
        return await this.generateS3SignedUrl(key, expiresIn);
      } else {
        return await this.generateLocalSignedUrl(key, expiresIn);
      }
    } catch (error: any) {
      console.error('生成簽名 URL 錯誤:', error);
      return null;
    }
  }

  private async generateS3SignedUrl(key: string, expiresIn: number): Promise<string> {
    if (!this.s3Client || !this.config.aws) {
      throw new Error('S3 客戶端未初始化');
    }

    const params = {
      Bucket: this.config.aws.bucketName,
      Key: key,
      Expires: expiresIn
    };

    return this.s3Client.getSignedUrl('getObject', params);
  }

  private async generateLocalSignedUrl(key: string, expiresIn: number): Promise<string> {
    if (!this.config.local) {
      throw new Error('本地儲存配置缺失');
    }

    // 對於本地儲存，生成帶有過期時間的 token
    const token = this.generateAccessToken(key, expiresIn);
    return `${this.config.local.baseUrl}/api/files/storage/${key}?token=${token}`;
  }

  private generateAccessToken(key: string, expiresIn: number): string {
    const expiryTime = Date.now() + (expiresIn * 1000);
    const payload = { key, exp: expiryTime };
    
    // 簡單的 base64 編碼，實際應用中應使用 JWT
    return Buffer.from(JSON.stringify(payload)).toString('base64');
  }

  public validateAccessToken(token: string, key: string): boolean {
    try {
      const payload = JSON.parse(Buffer.from(token, 'base64').toString());
      return payload.key === key && payload.exp > Date.now();
    } catch {
      return false;
    }
  }

  public async listFiles(prefix: string = '', maxKeys: number = 1000): Promise<FileMetadata[]> {
    try {
      if (this.config.provider === 'aws') {
        return await this.listS3Files(prefix, maxKeys);
      } else {
        return await this.listLocalFiles(prefix, maxKeys);
      }
    } catch (error: any) {
      console.error('列出檔案錯誤:', error);
      return [];
    }
  }

  private async listS3Files(prefix: string, maxKeys: number): Promise<FileMetadata[]> {
    if (!this.s3Client || !this.config.aws) {
      throw new Error('S3 客戶端未初始化');
    }

    const params: AWS.S3.ListObjectsV2Request = {
      Bucket: this.config.aws.bucketName,
      Prefix: prefix,
      MaxKeys: maxKeys
    };

    const result = await this.s3Client.listObjectsV2(params).promise();
    
    return (result.Contents || []).map(obj => ({
      key: obj.Key || '',
      size: obj.Size || 0,
      contentType: 'application/octet-stream',
      lastModified: obj.LastModified || new Date(),
      etag: obj.ETag
    }));
  }

  private async listLocalFiles(prefix: string, maxKeys: number): Promise<FileMetadata[]> {
    if (!this.config.local) {
      throw new Error('本地儲存配置缺失');
    }

    const searchDir = path.join(this.config.local.uploadDir, prefix);
    const files: FileMetadata[] = [];

    try {
      const entries = await fs.readdir(searchDir, { withFileTypes: true });
      
      for (const entry of entries.slice(0, maxKeys)) {
        if (entry.isFile()) {
          const filePath = path.join(searchDir, entry.name);
          const stats = await fs.stat(filePath);
          const key = path.relative(this.config.local.uploadDir, filePath).replace(/\\/g, '/');
          
          files.push({
            key,
            size: stats.size,
            contentType: this.getContentTypeFromExtension(path.extname(entry.name)),
            lastModified: stats.mtime
          });
        }
      }
    } catch {
      // 目錄不存在或無法讀取
    }

    return files;
  }

  private getContentTypeFromExtension(ext: string): string {
    const mimeTypes: { [key: string]: string } = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.webp': 'image/webp',
      '.pdf': 'application/pdf',
      '.txt': 'text/plain',
      '.json': 'application/json'
    };

    return mimeTypes[ext.toLowerCase()] || 'application/octet-stream';
  }

  public generateStorageKey(userId: string, type: 'photo' | 'document', originalName: string): string {
    const timestamp = Date.now();
    const uuid = uuidv4().substring(0, 8);
    const ext = path.extname(originalName);
    const baseName = path.basename(originalName, ext).replace(/[^a-zA-Z0-9]/g, '_');
    
    return `${type}s/${userId}/${timestamp}_${uuid}_${baseName}${ext}`;
  }

  public async getStorageStats(): Promise<{
    totalFiles: number;
    totalSize: number;
    byType: { [key: string]: { count: number; size: number } };
  }> {
    const files = await this.listFiles('', 10000);
    
    const stats = {
      totalFiles: files.length,
      totalSize: files.reduce((sum, file) => sum + file.size, 0),
      byType: {} as { [key: string]: { count: number; size: number } }
    };

    files.forEach(file => {
      const type = file.key.split('/')[0] || 'unknown';
      if (!stats.byType[type]) {
        stats.byType[type] = { count: 0, size: 0 };
      }
      stats.byType[type].count++;
      stats.byType[type].size += file.size;
    });

    return stats;
  }
}

export const cloudStorageService = new CloudStorageService();