"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.fileUploadService = exports.FileUploadService = void 0;
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const promises_1 = __importDefault(require("fs/promises"));
const sharp_1 = __importDefault(require("sharp"));
const uuid_1 = require("uuid");
class FileUploadService {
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
    async ensureUploadDirectory() {
        try {
            await promises_1.default.access(this.uploadDir);
        }
        catch {
            await promises_1.default.mkdir(this.uploadDir, { recursive: true });
            await promises_1.default.mkdir(path_1.default.join(this.uploadDir, 'photos'), { recursive: true });
            await promises_1.default.mkdir(path_1.default.join(this.uploadDir, 'documents'), { recursive: true });
            await promises_1.default.mkdir(path_1.default.join(this.uploadDir, 'temp'), { recursive: true });
        }
    }
    getMulterConfig(type = 'photo') {
        const storage = multer_1.default.diskStorage({
            destination: (req, file, cb) => {
                const subDir = type === 'photo' ? 'photos' : 'documents';
                cb(null, path_1.default.join(this.uploadDir, subDir));
            },
            filename: (req, file, cb) => {
                const uniqueId = (0, uuid_1.v4)();
                const ext = path_1.default.extname(file.originalname);
                cb(null, `${uniqueId}${ext}`);
            }
        });
        return (0, multer_1.default)({
            storage,
            limits: {
                fileSize: this.maxFileSize,
                files: type === 'photo' ? 10 : 5 // Max 10 photos or 5 documents
            },
            fileFilter: (req, file, cb) => {
                if (this.allowedMimeTypes.includes(file.mimetype)) {
                    cb(null, true);
                }
                else {
                    cb(new Error(`不支援的檔案類型: ${file.mimetype}`));
                }
            }
        });
    }
    async processPhoto(filePath, options = {}) {
        const { maxWidth = 1920, maxHeight = 1080, quality = 85, format = 'jpeg' } = options;
        const processedPath = filePath.replace(path_1.default.extname(filePath), `_processed.${format}`);
        await (0, sharp_1.default)(filePath)
            .resize(maxWidth, maxHeight, {
            fit: 'inside',
            withoutEnlargement: true
        })
            .jpeg({ quality })
            .toFile(processedPath);
        // 刪除原始檔案
        await promises_1.default.unlink(filePath);
        return processedPath;
    }
    async processMultiplePhotos(files, options) {
        const processedFiles = [];
        for (const file of files) {
            try {
                const processedPath = await this.processPhoto(file.path, options);
                const uploadedFile = {
                    id: (0, uuid_1.v4)(),
                    originalName: file.originalname,
                    filename: path_1.default.basename(processedPath),
                    path: processedPath,
                    size: file.size,
                    mimetype: file.mimetype,
                    url: this.getFileUrl(path_1.default.basename(processedPath), 'photo')
                };
                processedFiles.push(uploadedFile);
            }
            catch (error) {
                console.error(`處理照片失敗: ${file.originalname}`, error);
                // 清理失敗的檔案
                try {
                    await promises_1.default.unlink(file.path);
                }
                catch { }
            }
        }
        return processedFiles;
    }
    getFileUrl(filename, type) {
        const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
        return `${baseUrl}/api/files/${type}/${filename}`;
    }
    async deleteFile(filePath) {
        try {
            await promises_1.default.unlink(filePath);
        }
        catch (error) {
            console.error('刪除檔案失敗:', error);
        }
    }
    async deleteMultipleFiles(filePaths) {
        await Promise.all(filePaths.map(path => this.deleteFile(path)));
    }
    validateFileType(mimetype, allowedTypes) {
        return allowedTypes.includes(mimetype);
    }
    validateFileSize(size, maxSize = this.maxFileSize) {
        return size <= maxSize;
    }
    generateThumbnail(filePath, width = 300, height = 300) {
        const thumbnailPath = filePath.replace(path_1.default.extname(filePath), '_thumb.jpeg');
        return (0, sharp_1.default)(filePath)
            .resize(width, height, {
            fit: 'cover',
            position: 'center'
        })
            .jpeg({ quality: 80 })
            .toFile(thumbnailPath)
            .then(() => thumbnailPath);
    }
}
exports.FileUploadService = FileUploadService;
exports.fileUploadService = new FileUploadService();
//# sourceMappingURL=FileUploadService.js.map