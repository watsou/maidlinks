import express from 'express';
import path from 'path';
import { fileUploadService } from '../services/FileUploadService';
import { authenticateToken as authMiddleware } from '../middleware/auth';

const router = express.Router();

// 照片上傳路由
router.post('/photos', authMiddleware, (req: any, res: any) => {
  const upload = fileUploadService.getMulterConfig('photo');
  
  upload.array('photos', 10)(req, res, async (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: '照片上傳失敗',
        error: err.message
      });
    }

    try {
      const files = req.files as Express.Multer.File[];
      
      if (!files || files.length === 0) {
        return res.status(400).json({
          success: false,
          message: '請選擇要上傳的照片'
        });
      }

      // 處理照片（調整尺寸、壓縮）
      const processedFiles = await fileUploadService.processMultiplePhotos(files, {
        maxWidth: 1920,
        maxHeight: 1080,
        quality: 85,
        format: 'jpeg'
      });

      res.json({
        success: true,
        message: `成功上傳 ${processedFiles.length} 張照片`,
        data: {
          files: processedFiles,
          count: processedFiles.length
        }
      });

    } catch (error: any) {
      console.error('照片處理錯誤:', error);
      res.status(500).json({
        success: false,
        message: '照片處理失敗',
        error: error instanceof Error ? error.message : '未知錯誤'
      });
    }
  });
});

// 文件上傳路由
router.post('/documents', authMiddleware, (req: any, res: any) => {
  const upload = fileUploadService.getMulterConfig('document');
  
  upload.single('document')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: '文件上傳失敗',
        error: err.message
      });
    }

    try {
      const file = req.file;
      
      if (!file) {
        return res.status(400).json({
          success: false,
          message: '請選擇要上傳的文件'
        });
      }

      const uploadedFile = {
        id: require('crypto').randomUUID(),
        originalName: file.originalname,
        filename: file.filename,
        path: file.path,
        size: file.size,
        mimetype: file.mimetype,
        url: fileUploadService.getFileUrl(file.filename, 'document')
      };

      res.json({
        success: true,
        message: '文件上傳成功',
        data: uploadedFile
      });

    } catch (error: any) {
      console.error('文件上傳錯誤:', error);
      res.status(500).json({
        success: false,
        message: '文件上傳失敗',
        error: error instanceof Error ? error.message : '未知錯誤'
      });
    }
  });
});

// 檔案服務路由 - 提供照片
router.get('/photo/:filename', (req: any, res: any) => {
  const { filename } = req.params;
  const filePath = path.join(process.env.UPLOAD_DIR || 'uploads', 'photos', filename);
  
  res.sendFile(path.resolve(filePath), (err: any) => {
    if (err) {
      res.status(404).json({
        success: false,
        message: '照片不存在'
      });
    }
  });
});

// 檔案服務路由 - 提供文件
router.get('/document/:filename', (req: any, res: any) => {
  const { filename } = req.params;
  const filePath = path.join(process.env.UPLOAD_DIR || 'uploads', 'documents', filename);
  
  res.sendFile(path.resolve(filePath), (err: any) => {
    if (err) {
      res.status(404).json({
        success: false,
        message: '文件不存在'
      });
    }
  });
});

// 刪除照片
router.delete('/photo/:filename', authMiddleware, async (req: any, res: any) => {
  try {
    const { filename } = req.params;
    const filePath = path.join(process.env.UPLOAD_DIR || 'uploads', 'photos', filename);
    
    await fileUploadService.deleteFile(filePath);
    
    res.json({
      success: true,
      message: '照片刪除成功'
    });
  } catch (error: any) {
    console.error('刪除照片錯誤:', error);
    res.status(500).json({
      success: false,
      message: '刪除照片失敗',
      error: error instanceof Error ? error.message : '未知錯誤'
    });
  }
});

// 刪除文件
router.delete('/document/:filename', authMiddleware, async (req: any, res: any) => {
  try {
    const { filename } = req.params;
    const filePath = path.join(process.env.UPLOAD_DIR || 'uploads', 'documents', filename);
    
    await fileUploadService.deleteFile(filePath);
    
    res.json({
      success: true,
      message: '文件刪除成功'
    });
  } catch (error: any) {
    console.error('刪除文件錯誤:', error);
    res.status(500).json({
      success: false,
      message: '刪除文件失敗',
      error: error instanceof Error ? error.message : '未知錯誤'
    });
  }
});

// 生成縮圖
router.post('/thumbnail/:filename', authMiddleware, async (req: any, res: any) => {
  try {
    const { filename } = req.params;
    const { width = 300, height = 300 } = req.body;
    
    const filePath = path.join(process.env.UPLOAD_DIR || 'uploads', 'photos', filename);
    const thumbnailPath = await fileUploadService.generateThumbnail(filePath, width, height);
    
    res.json({
      success: true,
      message: '縮圖生成成功',
      data: {
        thumbnailUrl: fileUploadService.getFileUrl(path.basename(thumbnailPath), 'photo')
      }
    });
  } catch (error: any) {
    console.error('生成縮圖錯誤:', error);
    res.status(500).json({
      success: false,
      message: '生成縮圖失敗',
      error: error instanceof Error ? error.message : '未知錯誤'
    });
  }
});

export default router;