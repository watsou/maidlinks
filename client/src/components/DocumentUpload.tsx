import React, { useState, useRef, useCallback } from 'react';
import { 
  DocumentIcon, 
  XMarkIcon, 
  ArrowUpTrayIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ClockIcon
} from '@heroicons/react/24/outline';

interface DocumentUploadProps {
  onDocumentUploaded: (document: UploadedDocument) => void;
  documentType: 'passport' | 'id_card' | 'work_permit' | 'certificate';
  existingDocument?: UploadedDocument;
  disabled?: boolean;
}

interface UploadedDocument {
  id: string;
  type: 'passport' | 'id_card' | 'work_permit' | 'certificate';
  url: string;
  filename: string;
  originalName: string;
  size: number;
  ocrData?: OCRResult;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  uploadedAt: Date;
}

interface OCRResult {
  extractedText: string;
  confidence: number;
  detectedFields: {
    name?: string;
    idNumber?: string;
    expiryDate?: string;
    issueDate?: string;
    nationality?: string;
    dateOfBirth?: string;
  };
}

interface DocumentPreview {
  file: File;
  preview: string;
  id: string;
}

const documentTypeLabels = {
  passport: '護照',
  id_card: '身份證',
  work_permit: '工作證',
  certificate: '證書'
};

export const DocumentUpload: React.FC<DocumentUploadProps> = ({
  onDocumentUploaded,
  documentType,
  existingDocument,
  disabled = false
}) => {
  const [preview, setPreview] = useState<DocumentPreview | null>(null);
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ocrResult, setOcrResult] = useState<OCRResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) return;

    const file = files[0];

    // 檢查檔案類型
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      setError('只能上傳 JPG、PNG、WebP 或 PDF 檔案');
      return;
    }

    // 檢查檔案大小 (10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError('檔案不能超過 10MB');
      return;
    }

    setError(null);

    // 如果是圖片，創建預覽
    if (file.type.startsWith('image/')) {
      const previewUrl = URL.createObjectURL(file);
      setPreview({
        file,
        preview: previewUrl,
        id: Math.random().toString(36).substr(2, 9)
      });
    } else {
      // PDF 檔案
      setPreview({
        file,
        preview: '',
        id: Math.random().toString(36).substr(2, 9)
      });
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (disabled) return;
    
    const files = e.dataTransfer.files;
    handleFileSelect(files);
  }, [handleFileSelect, disabled]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const removePreview = useCallback(() => {
    if (preview && preview.preview) {
      URL.revokeObjectURL(preview.preview);
    }
    setPreview(null);
    setOcrResult(null);
    setError(null);
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [preview]);

  const uploadDocument = async () => {
    if (!preview) return;

    setUploading(true);
    setProcessing(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('document', preview.file);
      formData.append('documentType', documentType);

      const response = await fetch('/api/files/documents', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || '上傳失敗');
      }

      const result = await response.json();
      
      if (result.success) {
        // 處理 OCR
        await processOCR(result.data.filename);
      } else {
        throw new Error(result.message || '上傳失敗');
      }
    } catch (error) {
      console.error('上傳錯誤:', error);
      setError(error instanceof Error ? error.message : '上傳失敗');
      setUploading(false);
      setProcessing(false);
    }
  };

  const processOCR = async (filename: string) => {
    try {
      const response = await fetch('/api/ocr/process', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          filename,
          documentType
        })
      });

      if (!response.ok) {
        throw new Error('OCR 處理失敗');
      }

      const result = await response.json();
      
      if (result.success) {
        setOcrResult(result.data.ocrResult);
        
        const uploadedDocument: UploadedDocument = {
          id: Math.random().toString(36).substr(2, 9),
          type: documentType,
          url: `/api/files/document/${filename}`,
          filename,
          originalName: preview!.file.name,
          size: preview!.file.size,
          ocrData: result.data.ocrResult,
          verificationStatus: result.data.verificationStatus,
          uploadedAt: new Date()
        };

        onDocumentUploaded(uploadedDocument);
        
        // 清理預覽
        if (preview && preview.preview) {
          URL.revokeObjectURL(preview.preview);
        }
        setPreview(null);
        
        // 重置檔案輸入
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      } else {
        throw new Error(result.message || 'OCR 處理失敗');
      }
    } catch (error) {
      console.error('OCR 錯誤:', error);
      setError(error instanceof Error ? error.message : 'OCR 處理失敗');
    } finally {
      setUploading(false);
      setProcessing(false);
    }
  };

  const getVerificationStatusIcon = (status: string) => {
    switch (status) {
      case 'verified':
        return <CheckCircleIcon className="h-5 w-5 text-green-500" />;
      case 'rejected':
        return <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />;
      case 'pending':
      default:
        return <ClockIcon className="h-5 w-5 text-yellow-500" />;
    }
  };

  const getVerificationStatusText = (status: string) => {
    switch (status) {
      case 'verified':
        return '已驗證';
      case 'rejected':
        return '驗證失敗';
      case 'pending':
      default:
        return '待驗證';
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-gray-900">
          {documentTypeLabels[documentType]}
        </h4>
        {existingDocument && (
          <div className="flex items-center space-x-2">
            {getVerificationStatusIcon(existingDocument.verificationStatus)}
            <span className="text-sm text-gray-600">
              {getVerificationStatusText(existingDocument.verificationStatus)}
            </span>
          </div>
        )}
      </div>

      {/* 現有文件顯示 */}
      {existingDocument && !preview && (
        <div className="border rounded-lg p-4 bg-gray-50">
          <div className="flex items-center space-x-3">
            <DocumentIcon className="h-8 w-8 text-gray-400" />
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-900">
                {existingDocument.originalName}
              </p>
              <p className="text-xs text-gray-500">
                {formatFileSize(existingDocument.size)} • 
                上傳於 {new Date(existingDocument.uploadedAt).toLocaleDateString()}
              </p>
            </div>
            <div className="flex items-center space-x-2">
              {getVerificationStatusIcon(existingDocument.verificationStatus)}
              <span className="text-sm text-gray-600">
                {getVerificationStatusText(existingDocument.verificationStatus)}
              </span>
            </div>
          </div>

          {/* OCR 結果顯示 */}
          {existingDocument.ocrData && (
            <div className="mt-4 p-3 bg-white rounded border">
              <h5 className="text-sm font-medium text-gray-900 mb-2">識別結果</h5>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {existingDocument.ocrData.detectedFields.name && (
                  <div>
                    <span className="text-gray-500">姓名:</span>
                    <span className="ml-2 text-gray-900">{existingDocument.ocrData.detectedFields.name}</span>
                  </div>
                )}
                {existingDocument.ocrData.detectedFields.idNumber && (
                  <div>
                    <span className="text-gray-500">證件號碼:</span>
                    <span className="ml-2 text-gray-900">{existingDocument.ocrData.detectedFields.idNumber}</span>
                  </div>
                )}
                {existingDocument.ocrData.detectedFields.expiryDate && (
                  <div>
                    <span className="text-gray-500">到期日期:</span>
                    <span className="ml-2 text-gray-900">{existingDocument.ocrData.detectedFields.expiryDate}</span>
                  </div>
                )}
                {existingDocument.ocrData.detectedFields.nationality && (
                  <div>
                    <span className="text-gray-500">國籍:</span>
                    <span className="ml-2 text-gray-900">{existingDocument.ocrData.detectedFields.nationality}</span>
                  </div>
                )}
              </div>
              <div className="mt-2 text-xs text-gray-500">
                識別信心度: {Math.round(existingDocument.ocrData.confidence * 100)}%
              </div>
            </div>
          )}
        </div>
      )}

      {/* 上傳區域 */}
      {(!existingDocument || preview) && (
        <div
          className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
            disabled 
              ? 'border-gray-200 bg-gray-50' 
              : 'border-gray-300 hover:border-gray-400 bg-white'
          }`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
        >
          <DocumentIcon className="mx-auto h-12 w-12 text-gray-400" />
          <div className="mt-4">
            <label htmlFor={`document-upload-${documentType}`} className={`cursor-pointer ${disabled ? 'cursor-not-allowed' : ''}`}>
              <span className="mt-2 block text-sm font-medium text-gray-900">
                拖拽{documentTypeLabels[documentType]}到此處或點擊選擇
              </span>
              <span className="mt-1 block text-xs text-gray-500">
                支援 JPG, PNG, WebP, PDF 格式，最大 10MB
              </span>
            </label>
            <input
              ref={fileInputRef}
              id={`document-upload-${documentType}`}
              name={`document-upload-${documentType}`}
              type="file"
              className="sr-only"
              accept="image/*,.pdf"
              onChange={(e) => handleFileSelect(e.target.files)}
              disabled={disabled}
            />
          </div>
        </div>
      )}

      {/* 錯誤訊息 */}
      {error && (
        <div className="rounded-md bg-red-50 p-4">
          <div className="text-sm text-red-700">{error}</div>
        </div>
      )}

      {/* 文件預覽 */}
      {preview && (
        <div className="space-y-4">
          <div className="border rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h5 className="text-sm font-medium text-gray-900">文件預覽</h5>
              <button
                type="button"
                onClick={removePreview}
                className="text-gray-400 hover:text-gray-600"
                disabled={uploading}
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>

            {preview.preview ? (
              <div className="aspect-video bg-gray-100 rounded overflow-hidden">
                <img
                  src={preview.preview}
                  alt={preview.file.name}
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <div className="aspect-video bg-gray-100 rounded flex items-center justify-center">
                <div className="text-center">
                  <DocumentIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <p className="mt-2 text-sm text-gray-600">{preview.file.name}</p>
                  <p className="text-xs text-gray-500">PDF 檔案</p>
                </div>
              </div>
            )}

            <div className="mt-3 text-sm text-gray-600">
              <p>檔案名稱: {preview.file.name}</p>
              <p>檔案大小: {formatFileSize(preview.file.size)}</p>
            </div>
          </div>

          {/* 上傳按鈕 */}
          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={removePreview}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50"
              disabled={uploading}
            >
              取消
            </button>
            <button
              type="button"
              onClick={uploadDocument}
              disabled={uploading || !preview}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {uploading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  {processing ? 'OCR 處理中...' : '上傳中...'}
                </>
              ) : (
                <>
                  <ArrowUpTrayIcon className="-ml-1 mr-2 h-4 w-4" />
                  上傳並驗證
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};