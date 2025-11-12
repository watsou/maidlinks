"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.cloudStorageService = exports.CloudStorageService = void 0;
const aws_sdk_1 = __importDefault(require("aws-sdk"));
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
const uuid_1 = require("uuid");
class CloudStorageService {
    constructor(config) {
        this.config = config || this.getDefaultConfig();
        if (this.config.provider === 'aws' && this.config.aws) {
            this.initializeS3Client();
        }
    }
    getDefaultConfig() {
        const provider = process.env.STORAGE_PROVIDER || 'local';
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
    initializeS3Client() {
        if (!this.config.aws) {
            throw new Error('AWS 配置缺失');
        }
        aws_sdk_1.default.config.update({
            accessKeyId: this.config.aws.accessKeyId,
            secretAccessKey: this.config.aws.secretAccessKey,
            region: this.config.aws.region
        });
        this.s3Client = new aws_sdk_1.default.S3();
    }
    async uploadFile(filePath, key, contentType, isPublic = false) {
        try {
            if (this.config.provider === 'aws') {
                return await this.uploadToS3(filePath, key, contentType, isPublic);
            }
            else {
                return await this.uploadToLocal(filePath, key, contentType);
            }
        }
        catch (error) {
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
    async uploadToS3(filePath, key, contentType, isPublic) {
        if (!this.s3Client || !this.config.aws) {
            throw new Error('S3 客戶端未初始化');
        }
        const fileBuffer = await promises_1.default.readFile(filePath);
        const fileSize = fileBuffer.length;
        const uploadParams = {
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
    async uploadToLocal(filePath, key, contentType) {
        if (!this.config.local) {
            throw new Error('本地儲存配置缺失');
        }
        const targetPath = path_1.default.join(this.config.local.uploadDir, key);
        const targetDir = path_1.default.dirname(targetPath);
        // 確保目標目錄存在
        await promises_1.default.mkdir(targetDir, { recursive: true });
        // 複製檔案到目標位置
        await promises_1.default.copyFile(filePath, targetPath);
        const stats = await promises_1.default.stat(targetPath);
        const url = `${this.config.local.baseUrl}/api/files/storage/${key}`;
        return {
            success: true,
            url,
            key,
            size: stats.size,
            contentType
        };
    }
    async deleteFile(key) {
        try {
            if (this.config.provider === 'aws') {
                return await this.deleteFromS3(key);
            }
            else {
                return await this.deleteFromLocal(key);
            }
        }
        catch (error) {
            console.error('檔案刪除錯誤:', error);
            return false;
        }
    }
    async deleteFromS3(key) {
        if (!this.s3Client || !this.config.aws) {
            throw new Error('S3 客戶端未初始化');
        }
        const deleteParams = {
            Bucket: this.config.aws.bucketName,
            Key: key
        };
        await this.s3Client.deleteObject(deleteParams).promise();
        return true;
    }
    async deleteFromLocal(key) {
        if (!this.config.local) {
            throw new Error('本地儲存配置缺失');
        }
        const filePath = path_1.default.join(this.config.local.uploadDir, key);
        try {
            await promises_1.default.unlink(filePath);
            return true;
        }
        catch (error) {
            // 檔案可能不存在
            return false;
        }
    }
    async getFileMetadata(key) {
        try {
            if (this.config.provider === 'aws') {
                return await this.getS3FileMetadata(key);
            }
            else {
                return await this.getLocalFileMetadata(key);
            }
        }
        catch (error) {
            console.error('獲取檔案資訊錯誤:', error);
            return null;
        }
    }
    async getS3FileMetadata(key) {
        if (!this.s3Client || !this.config.aws) {
            throw new Error('S3 客戶端未初始化');
        }
        const params = {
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
    async getLocalFileMetadata(key) {
        if (!this.config.local) {
            throw new Error('本地儲存配置缺失');
        }
        const filePath = path_1.default.join(this.config.local.uploadDir, key);
        try {
            const stats = await promises_1.default.stat(filePath);
            return {
                key,
                size: stats.size,
                contentType: this.getContentTypeFromExtension(path_1.default.extname(key)),
                lastModified: stats.mtime
            };
        }
        catch {
            return null;
        }
    }
    async generateSignedUrl(key, expiresIn = 3600) {
        try {
            if (this.config.provider === 'aws') {
                return await this.generateS3SignedUrl(key, expiresIn);
            }
            else {
                return await this.generateLocalSignedUrl(key, expiresIn);
            }
        }
        catch (error) {
            console.error('生成簽名 URL 錯誤:', error);
            return null;
        }
    }
    async generateS3SignedUrl(key, expiresIn) {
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
    async generateLocalSignedUrl(key, expiresIn) {
        if (!this.config.local) {
            throw new Error('本地儲存配置缺失');
        }
        // 對於本地儲存，生成帶有過期時間的 token
        const token = this.generateAccessToken(key, expiresIn);
        return `${this.config.local.baseUrl}/api/files/storage/${key}?token=${token}`;
    }
    generateAccessToken(key, expiresIn) {
        const expiryTime = Date.now() + (expiresIn * 1000);
        const payload = { key, exp: expiryTime };
        // 簡單的 base64 編碼，實際應用中應使用 JWT
        return Buffer.from(JSON.stringify(payload)).toString('base64');
    }
    validateAccessToken(token, key) {
        try {
            const payload = JSON.parse(Buffer.from(token, 'base64').toString());
            return payload.key === key && payload.exp > Date.now();
        }
        catch {
            return false;
        }
    }
    async listFiles(prefix = '', maxKeys = 1000) {
        try {
            if (this.config.provider === 'aws') {
                return await this.listS3Files(prefix, maxKeys);
            }
            else {
                return await this.listLocalFiles(prefix, maxKeys);
            }
        }
        catch (error) {
            console.error('列出檔案錯誤:', error);
            return [];
        }
    }
    async listS3Files(prefix, maxKeys) {
        if (!this.s3Client || !this.config.aws) {
            throw new Error('S3 客戶端未初始化');
        }
        const params = {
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
    async listLocalFiles(prefix, maxKeys) {
        if (!this.config.local) {
            throw new Error('本地儲存配置缺失');
        }
        const searchDir = path_1.default.join(this.config.local.uploadDir, prefix);
        const files = [];
        try {
            const entries = await promises_1.default.readdir(searchDir, { withFileTypes: true });
            for (const entry of entries.slice(0, maxKeys)) {
                if (entry.isFile()) {
                    const filePath = path_1.default.join(searchDir, entry.name);
                    const stats = await promises_1.default.stat(filePath);
                    const key = path_1.default.relative(this.config.local.uploadDir, filePath).replace(/\\/g, '/');
                    files.push({
                        key,
                        size: stats.size,
                        contentType: this.getContentTypeFromExtension(path_1.default.extname(entry.name)),
                        lastModified: stats.mtime
                    });
                }
            }
        }
        catch {
            // 目錄不存在或無法讀取
        }
        return files;
    }
    getContentTypeFromExtension(ext) {
        const mimeTypes = {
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
    generateStorageKey(userId, type, originalName) {
        const timestamp = Date.now();
        const uuid = (0, uuid_1.v4)().substring(0, 8);
        const ext = path_1.default.extname(originalName);
        const baseName = path_1.default.basename(originalName, ext).replace(/[^a-zA-Z0-9]/g, '_');
        return `${type}s/${userId}/${timestamp}_${uuid}_${baseName}${ext}`;
    }
    async getStorageStats() {
        const files = await this.listFiles('', 10000);
        const stats = {
            totalFiles: files.length,
            totalSize: files.reduce((sum, file) => sum + file.size, 0),
            byType: {}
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
exports.CloudStorageService = CloudStorageService;
exports.cloudStorageService = new CloudStorageService();
//# sourceMappingURL=CloudStorageService.js.map