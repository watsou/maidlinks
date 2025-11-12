import React, { useState, useEffect } from 'react';
import { PhotoUpload } from './PhotoUpload';
import { PhotoGallery } from './PhotoGallery';

interface Photo {
  id: string;
  url: string;
  filename: string;
  originalName: string;
  size: number;
  uploadedAt?: Date;
  isProfilePhoto?: boolean;
}

interface PhotoManagerProps {
  userId?: string;
  maxPhotos?: number;
  editable?: boolean;
  onPhotosChange?: (photos: Photo[]) => void;
}

export const PhotoManager: React.FC<PhotoManagerProps> = ({
  userId,
  maxPhotos = 10,
  editable = true,
  onPhotosChange
}) => {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 載入現有照片
  useEffect(() => {
    if (userId) {
      loadPhotos();
    }
  }, [userId]);

  const loadPhotos = async () => {
    if (!userId) return;

    setLoading(true);
    try {
      const response = await fetch(`/api/users/${userId}/photos`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setPhotos(result.data || []);
        }
      }
    } catch (error) {
      console.error('載入照片失敗:', error);
      setError('載入照片失敗');
    } finally {
      setLoading(false);
    }
  };

  const handlePhotosUploaded = (newPhotos: Photo[]) => {
    const updatedPhotos = [...photos, ...newPhotos];
    setPhotos(updatedPhotos);
    onPhotosChange?.(updatedPhotos);
    setError(null);
  };

  const handlePhotoDelete = async (photoId: string) => {
    if (!window.confirm('確定要刪除這張照片嗎？')) {
      return;
    }

    try {
      const photo = photos.find(p => p.id === photoId);
      if (!photo) return;

      const response = await fetch(`/api/files/photo/${photo.filename}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.ok) {
        const updatedPhotos = photos.filter(p => p.id !== photoId);
        setPhotos(updatedPhotos);
        onPhotosChange?.(updatedPhotos);
      } else {
        const result = await response.json();
        setError(result.message || '刪除照片失敗');
      }
    } catch (error) {
      console.error('刪除照片錯誤:', error);
      setError('刪除照片失敗');
    }
  };

  const handleSetProfilePhoto = async (photoId: string) => {
    try {
      const response = await fetch(`/api/users/profile-photo`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ photoId })
      });

      if (response.ok) {
        // 更新照片狀態
        const updatedPhotos = photos.map(photo => ({
          ...photo,
          isProfilePhoto: photo.id === photoId
        }));
        setPhotos(updatedPhotos);
        onPhotosChange?.(updatedPhotos);
      } else {
        const result = await response.json();
        setError(result.message || '設定個人照片失敗');
      }
    } catch (error) {
      console.error('設定個人照片錯誤:', error);
      setError('設定個人照片失敗');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-gray-600">載入中...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 錯誤訊息 */}
      {error && (
        <div className="rounded-md bg-red-50 p-4">
          <div className="text-sm text-red-700">{error}</div>
        </div>
      )}

      {/* 照片上傳 */}
      {editable && photos.length < maxPhotos && (
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-4">上傳照片</h3>
          <PhotoUpload
            onPhotosUploaded={handlePhotosUploaded}
            maxPhotos={maxPhotos}
            existingPhotos={photos}
          />
        </div>
      )}

      {/* 照片展示 */}
      {photos.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">
              我的照片 ({photos.length}/{maxPhotos})
            </h3>
            {editable && (
              <div className="text-sm text-gray-500">
                點擊照片可放大檢視，星號可設為個人照片
              </div>
            )}
          </div>
          
          <PhotoGallery
            photos={photos}
            onPhotoDelete={editable ? handlePhotoDelete : undefined}
            onSetProfilePhoto={editable ? handleSetProfilePhoto : undefined}
            editable={editable}
          />
        </div>
      )}

      {/* 照片使用提示 */}
      {editable && (
        <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
          <div className="text-sm text-blue-800">
            <h4 className="font-medium mb-2">照片上傳提示：</h4>
            <ul className="list-disc list-inside space-y-1">
              <li>建議上傳清晰的個人照片，有助於提高僱主的信任度</li>
              <li>可上傳最多 {maxPhotos} 張照片</li>
              <li>支援 JPG、PNG、WebP 格式，單檔最大 10MB</li>
              <li>系統會自動調整照片尺寸和壓縮以優化載入速度</li>
              <li>請設定一張個人照片作為主要展示照片</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};