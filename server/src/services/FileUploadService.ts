import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';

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

export class FileUploadService {
  private uploadDir: string;
  private maxFileSize: number;
  private allowedMimeTypes: string[];

  constructor() {
    this.uploadDir = process.env.UPLOAD_DIR || 'uploads';
    this.maxFileSize = parseInt(process.env.MAX_FILE_SIZE || '10485760'); // 10MB
    this.allowedMimeTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'application/pdf',
      'image/jpg'
    ];
    this.ensureUploadDirectory();
  }

  private async ensureUploadDirectory(): Promise<void> {
    try {
      await fs.access(this.uploadDir);
    } catch {
      await fs.mkdir(this.uploadDir, { recursive: true });
      await fs.mkdir(path.join(this.uploadDir, 'photos'), { recursive: true });
      await fs.mkdir(path.join(this.uploadDir, 'documents'), { recursive: true });
      await fs.mkdir(path.join(this.uploadDir, 'temp'), { recursive: true });
    }
  }

  public getMulterConfig(type: 'photo' | 'document' = 'photo') {
    const storage = multer.diskStorage({
      destination: (req, file, cb) => {
        const subDir = type === 'photo' ? 'photos' : 'documents';
        cb(null, path.join(this.uploadDir, subDir));
      },
      filename: (req, file, cb) => {
        const uniqueId = uuidv4();
        const ext = path.extname(file.originalname);
        cb(null, `${uniqueId}${ext}`);
      }
    });

    return multer({
      storage,
      limits: {
        fileSize: this.maxFileSize,
        files: type === 'photo' ? 10 : 5 // Max 10 photos or 5 documents
      },
      fileFilter: (req, file, cb) => {
        if (this.allowedMimeTypes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new Error(`不支援的檔案類型: ${file.mimetype}`));
        }
      }
    });
  }

  public async processPhoto(
    filePath: string,
    options: PhotoProcessingOptions = {}
  ): Promise<string> {
    const {
      maxWidth = 1920,
      maxHeight = 1080,
      quality = 85,
      format = 'jpeg'
    } = options;

    const processedPath = filePath.replace(
      path.extname(filePath),
      `_processed.${format}`
    );

    await sharp(filePath)
      .resize(maxWidth, maxHeight, {
        fit: 'inside',
        withoutEnlargement: true
      })
      .jpeg({ quality })
      .toFile(processedPath);

    // 刪除原始檔案
    await fs.unlink(filePath);

    return processedPath;
  }

  public async processMultiplePhotos(
    files: Express.Multer.File[],
    options?: PhotoProcessingOptions
  ): Promise<UploadedFile[]> {
    const processedFiles: UploadedFile[] = [];

    for (const file of files) {
      try {
        const processedPath = await this.processPhoto(file.path, options);
        
        const uploadedFile: UploadedFile = {
          id: uuidv4(),
          originalName: file.originalname,
          filename: path.basename(processedPath),
          path: processedPath,
          size: file.size,
          mimetype: file.mimetype,
          url: this.getFileUrl(path.basename(processedPath), 'photo')
        };

        processedFiles.push(uploadedFile);
      } catch (error: any) {
        console.error(`處理照片失敗: ${file.originalname}`, error);
        // 清理失敗的檔案
        try {
          await fs.unlink(file.path);
        } catch {}
      }
    }

    return processedFiles;
  }

  public getFileUrl(filename: string, type: 'photo' | 'document'): string {
    const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
    return `${baseUrl}/api/files/${type}/${filename}`;
  }

  public async deleteFile(filePath: string): Promise<void> {
    try {
      await fs.unlink(filePath);
    } catch (error: any) {
      console.error('刪除檔案失敗:', error);
    }
  }

  public async deleteMultipleFiles(filePaths: string[]): Promise<void> {
    await Promise.all(filePaths.map(path => this.deleteFile(path)));
  }

  public validateFileType(mimetype: string, allowedTypes: string[]): boolean {
    return allowedTypes.includes(mimetype);
  }

  public validateFileSize(size: number, maxSize: number = this.maxFileSize): boolean {
    return size <= maxSize;
  }

  public generateThumbnail(filePath: string, width: number = 300, height: number = 300): Promise<string> {
    const thumbnailPath = filePath.replace(
      path.extname(filePath),
      '_thumb.jpeg'
    );

    return sharp(filePath)
      .resize(width, height, {
        fit: 'cover',
        position: 'center'
      })
      .jpeg({ quality: 80 })
      .toFile(thumbnailPath)
      .then(() => thumbnailPath);
  }
}

export const fileUploadService = new FileUploadService();