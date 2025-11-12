import React, { useState, useRef, useCallback } from 'react';
import { PhotoIcon, XMarkIcon, ArrowUpTrayIcon } from '@heroicons/react/24/outline';

interface PhotoUploadProps {
  onPhotosUploaded: (photos: UploadedPhoto[]) => void;
  maxPhotos?: number;
  existingPhotos?: UploadedPhoto[];
  disabled?: boolean;
}

interface UploadedPhoto {
  id: string;
  url: string;
  filename: string;
  originalName: string;
  size: number;
}

interface PhotoPreview {
  file: File;
  preview: string;
  id: string;
}

export const PhotoUpload: React.FC<PhotoUploadProps> = ({
  onPhotosUploaded,
  maxPhotos = 10,
  existingPhotos = [],
  disabled = false
}) => {
  const [previews, setPreviews] = useState<PhotoPreview[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = useCallback((files: FileList | null) => {
    if (!files) return;

    const newFiles = Array.from(files);
    const totalPhotos = existingPhotos.length + previews.length + newFiles.length;

    if (totalPhotos > maxPhotos) {
      setError(`最多只能上傳 ${maxPhotos} 張照片`);
      return;
    }

    setError(null);
    const newPreviews: PhotoPreview[] = [];

    newFiles.forEach((file) => {
      // 檢查檔案類型
      if (!file.type.startsWith('image/')) {
        setError('只能上傳圖片檔案');
        return;
      }

      // 檢查檔案大小 (10MB)
      if (file.size > 10 * 1024 * 1024) {
        setError('圖片檔案不能超過 10MB');
        return;
      }

      const preview: PhotoPreview = {
        file,
        preview: URL.createObjectURL(file),
        id: Math.random().toString(36).substr(2, 9)
      };

      newPreviews.push(preview);
    });

    setPreviews(prev => [...prev, ...newPreviews]);
  }, [existingPhotos.length, previews.length, maxPhotos]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (disabled) return;
    
    const files = e.dataTransfer.files;
    handleFileSelect(files);
  }, [handleFileSelect, disabled]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const removePreview = useCallback((id: string) => {
    setPreviews(prev => {
      const updated = prev.filter(p => p.id !== id);
      // 清理 URL
      const removed = prev.find(p => p.id === id);
      if (removed) {
        URL.revokeObjectURL(removed.preview);
      }
      return updated;
    });
  }, []);

  const uploadPhotos = async () => {
    if (previews.length === 0) return;

    setUploading(true);
    setUploadProgress(0);
    setError(null);

    try {
      const formData = new FormData();
      previews.forEach((preview) => {
        formData.append('photos', preview.file);
      });

      const response = await fetch('/api/files/photos', {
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
        onPhotosUploaded(result.data.files);
        
        // 清理預覽
        previews.forEach(preview => {
          URL.revokeObjectURL(preview.preview);
        });
        setPreviews([]);
        
        // 重置檔案輸入
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      } else {
        throw new Error(result.message || '上傳失敗');
      }
    } catch (error) {
      console.error('上傳錯誤:', error);
      setError(error instanceof Error ? error.message : '上傳失敗');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const totalPhotos = existingPhotos.length + previews.length;
  const canAddMore = totalPhotos < maxPhotos && !disabled;

  return (
    <div className="space-y-4">
      {/* 上傳區域 */}
      {canAddMore && (
        <div
          className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
            disabled 
              ? 'border-gray-200 bg-gray-50' 
              : 'border-gray-300 hover:border-gray-400 bg-white'
          }`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
        >
          <PhotoIcon className="mx-auto h-12 w-12 text-gray-400" />
          <div className="mt-4">
            <label htmlFor="photo-upload" className={`cursor-pointer ${disabled ? 'cursor-not-allowed' : ''}`}>
              <span className="mt-2 block text-sm font-medium text-gray-900">
                拖拽照片到此處或點擊選擇
              </span>
              <span className="mt-1 block text-xs text-gray-500">
                支援 JPG, PNG, WebP 格式，單檔最大 10MB
              </span>
              <span className="mt-1 block text-xs text-gray-500">
                已選擇 {totalPhotos}/{maxPhotos} 張照片
              </span>
            </label>
            <input
              ref={fileInputRef}
              id="photo-upload"
              name="photo-upload"
              type="file"
              className="sr-only"
              multiple
              accept="image/*"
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

      {/* 照片預覽 */}
      {(previews.length > 0 || existingPhotos.length > 0) && (
        <div className="space-y-4">
          <h4 className="text-sm font-medium text-gray-900">照片預覽</h4>
          
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {/* 現有照片 */}
            {existingPhotos.map((photo) => (
              <div key={photo.id} className="relative group">
                <div className="aspect-square overflow-hidden rounded-lg bg-gray-100">
                  <img
                    src={photo.url}
                    alt={photo.originalName}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-opacity rounded-lg" />
                <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-800">
                    已上傳
                  </span>
                </div>
              </div>
            ))}

            {/* 新選擇的照片預覽 */}
            {previews.map((preview) => (
              <div key={preview.id} className="relative group">
                <div className="aspect-square overflow-hidden rounded-lg bg-gray-100">
                  <img
                    src={preview.preview}
                    alt={preview.file.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-opacity rounded-lg" />
                <button
                  type="button"
                  onClick={() => removePreview(preview.id)}
                  className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-red-600 text-white rounded-full p-1 hover:bg-red-700"
                  disabled={uploading}
                >
                  <XMarkIcon className="h-4 w-4" />
                </button>
                <div className="absolute bottom-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800">
                    待上傳
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 上傳按鈕 */}
      {previews.length > 0 && (
        <div className="flex justify-end space-x-3">
          <button
            type="button"
            onClick={() => {
              previews.forEach(preview => {
                URL.revokeObjectURL(preview.preview);
              });
              setPreviews([]);
              if (fileInputRef.current) {
                fileInputRef.current.value = '';
              }
            }}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50"
            disabled={uploading}
          >
            清除
          </button>
          <button
            type="button"
            onClick={uploadPhotos}
            disabled={uploading || previews.length === 0}
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {uploading ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                上傳中...
              </>
            ) : (
              <>
                <ArrowUpTrayIcon className="-ml-1 mr-2 h-4 w-4" />
                上傳照片 ({previews.length})
              </>
            )}
          </button>
        </div>
      )}

      {/* 上傳進度 */}
      {uploading && uploadProgress > 0 && (
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${uploadProgress}%` }}
          />
        </div>
      )}
    </div>
  );
};