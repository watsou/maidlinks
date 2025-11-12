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
export declare class FileManagementService {
    private fileRecords;
    private permissions;
    uploadFile(userId: string, filePath: string, originalName: string, type: 'photo' | 'document', isPublic?: boolean, metadata?: any): Promise<{
        success: boolean;
        fileRecord?: FileRecord;
        error?: string;
    }>;
    deleteFile(fileId: string, requestUserId: string): Promise<{
        success: boolean;
        error?: string;
    }>;
    getFile(fileId: string, requestUserId: string): Promise<FileRecord | null>;
    getUserFiles(userId: string, type?: 'photo' | 'document', limit?: number): Promise<FileRecord[]>;
    generateAccessUrl(fileId: string, requestUserId: string, expiresIn?: number): Promise<string | null>;
    grantPermission(userId: string, fileId: string, permission: 'read' | 'write' | 'delete', grantedBy: string, expiresAt?: Date): void;
    revokePermission(userId: string, fileId: string, permission?: 'read' | 'write' | 'delete'): void;
    hasPermission(userId: string, fileId: string, permission: 'read' | 'write' | 'delete'): boolean;
    updateFileMetadata(fileId: string, requestUserId: string, metadata: any): Promise<{
        success: boolean;
        error?: string;
    }>;
    getFileStats(userId?: string): Promise<{
        totalFiles: number;
        totalSize: number;
        byType: {
            [key: string]: {
                count: number;
                size: number;
            };
        };
        byUser?: {
            [key: string]: {
                count: number;
                size: number;
            };
        };
    }>;
    private generateFileId;
    private getContentType;
    cleanupExpiredPermissions(): Promise<number>;
    migrateToCloudStorage(fileId: string): Promise<{
        success: boolean;
        error?: string;
    }>;
}
export declare const fileManagementService: FileManagementService;
//# sourceMappingURL=FileManagementService.d.ts.map