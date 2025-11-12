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
export declare class CloudStorageService {
    private config;
    private s3Client?;
    constructor(config?: StorageConfig);
    private getDefaultConfig;
    private initializeS3Client;
    uploadFile(filePath: string, key: string, contentType: string, isPublic?: boolean): Promise<UploadResult>;
    private uploadToS3;
    private uploadToLocal;
    deleteFile(key: string): Promise<boolean>;
    private deleteFromS3;
    private deleteFromLocal;
    getFileMetadata(key: string): Promise<FileMetadata | null>;
    private getS3FileMetadata;
    private getLocalFileMetadata;
    generateSignedUrl(key: string, expiresIn?: number): Promise<string | null>;
    private generateS3SignedUrl;
    private generateLocalSignedUrl;
    private generateAccessToken;
    validateAccessToken(token: string, key: string): boolean;
    listFiles(prefix?: string, maxKeys?: number): Promise<FileMetadata[]>;
    private listS3Files;
    private listLocalFiles;
    private getContentTypeFromExtension;
    generateStorageKey(userId: string, type: 'photo' | 'document', originalName: string): string;
    getStorageStats(): Promise<{
        totalFiles: number;
        totalSize: number;
        byType: {
            [key: string]: {
                count: number;
                size: number;
            };
        };
    }>;
}
export declare const cloudStorageService: CloudStorageService;
//# sourceMappingURL=CloudStorageService.d.ts.map