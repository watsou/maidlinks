import multer from 'multer';
export interface UploadedFile {
    id: string;
    originalName: string;
    filename: string;
    path: string;
    size: number;
    mimetype: string;
    url: string;
}
export interface PhotoProcessingOptions {
    maxWidth?: number;
    maxHeight?: number;
    quality?: number;
    format?: 'jpeg' | 'png' | 'webp';
}
export declare class FileUploadService {
    private uploadDir;
    private maxFileSize;
    private allowedMimeTypes;
    constructor();
    private ensureUploadDirectory;
    getMulterConfig(type?: 'photo' | 'document'): multer.Multer;
    processPhoto(filePath: string, options?: PhotoProcessingOptions): Promise<string>;
    processMultiplePhotos(files: Express.Multer.File[], options?: PhotoProcessingOptions): Promise<UploadedFile[]>;
    getFileUrl(filename: string, type: 'photo' | 'document'): string;
    deleteFile(filePath: string): Promise<void>;
    deleteMultipleFiles(filePaths: string[]): Promise<void>;
    validateFileType(mimetype: string, allowedTypes: string[]): boolean;
    validateFileSize(size: number, maxSize?: number): boolean;
    generateThumbnail(filePath: string, width?: number, height?: number): Promise<string>;
}
export declare const fileUploadService: FileUploadService;
//# sourceMappingURL=FileUploadService.d.ts.map