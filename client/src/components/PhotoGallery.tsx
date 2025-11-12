import React, { useState } from 'react';

interface Photo {
  id: string;
  url: string;
  filename: string;
  originalName: string;
  size: number;
  uploadedAt?: Date;
  isProfilePhoto?: boolean;
}

interface PhotoGalleryProps {
  photos: Photo[];
  onPhotoDelete?: (photoId: string) => void;
  onSetProfilePhoto?: (photoId: string) => void;
  editable?: boolean;
  maxHeight?: string;
  isOpen?: boolean;
  initialIndex?: number;
  onClose?: () => void;
}

const PhotoGallery: React.FC<PhotoGalleryProps> = ({
  photos,
  onPhotoDelete,
  onSetProfilePhoto,
  editable = false,
  maxHeight = 'max-h-96',
  isOpen = false,
  initialIndex = 0,
  onClose
}) => {
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  const openLightbox = (photo: Photo, index: number) => {
    setSelectedPhoto(photo);
    setCurrentIndex(index);
  };

  const closeLightbox = () => {
    setSelectedPhoto(null);
    if (onClose) {
      onClose();
    }
  };

  const navigatePhoto = (direction: 'prev' | 'next') => {
    if (!selectedPhoto) return;

    let newIndex = currentIndex;
    if (direction === 'prev') {
      newIndex = currentIndex > 0 ? currentIndex - 1 : photos.length - 1;
    } else {
      newIndex = currentIndex < photos.length - 1 ? currentIndex + 1 : 0;
    }

    setCurrentIndex(newIndex);
    setSelectedPhoto(photos[newIndex]);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      closeLightbox();
    } else if (e.key === 'ArrowLeft') {
      navigatePhoto('prev');
    } else if (e.key === 'ArrowRight') {
      navigatePhoto('next');
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // 處理外部控制的燈箱開啟
  React.useEffect(() => {
    if (isOpen && photos.length > 0) {
      const index = Math.max(0, Math.min(initialIndex, photos.length - 1));
      setCurrentIndex(index);
      setSelectedPhoto(photos[index]);
    } else if (!isOpen) {
      setSelectedPhoto(null);
    }
  }, [isOpen, initialIndex, photos]);

  if (photos.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="mx-auto h-12 w-12 text-gray-400">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
        <h3 className="mt-2 text-sm font-medium text-gray-900">尚未上傳照片</h3>
        <p className="mt-1 text-sm text-gray-500">開始上傳照片來建立您的個人檔案</p>
      </div>
    );
  }

  return (
    <>
      {/* 照片網格 */}
      <div className={`${maxHeight} overflow-y-auto`}>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {photos.map((photo, index) => (
            <div key={photo.id} className="relative group">
              <div className="aspect-square overflow-hidden rounded-lg bg-gray-100 cursor-pointer">
                <img
                  src={photo.url}
                  alt={photo.originalName}
                  className="h-full w-full object-cover transition-transform group-hover:scale-105"
                  onClick={() => openLightbox(photo, index)}
                />
              </div>

              {/* 個人照片標記 */}
              {photo.isProfilePhoto && (
                <div className="absolute top-2 left-2">
                  <svg className="h-5 w-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                </div>
              )}

              {/* 操作按鈕 */}
              {editable && (
                <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity space-y-1">
                  {onSetProfilePhoto && !photo.isProfilePhoto && (
                    <button
                      onClick={() => onSetProfilePhoto(photo.id)}
                      className="block p-1 bg-white rounded-full shadow-sm hover:bg-gray-50"
                      title="設為個人照片"
                    >
                      <svg className="h-4 w-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                      </svg>
                    </button>
                  )}
                  
                  {onPhotoDelete && (
                    <button
                      onClick={() => onPhotoDelete(photo.id)}
                      className="block p-1 bg-white rounded-full shadow-sm hover:bg-red-50"
                      title="刪除照片"
                    >
                      <svg className="h-4 w-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  )}
                </div>
              )}

              {/* 放大鏡圖示 */}
              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-opacity rounded-lg flex items-center justify-center">
                <svg className="h-8 w-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 燈箱 */}
      {(selectedPhoto || isOpen) && photos.length > 0 && (
        <div 
          className="fixed inset-0 z-50 bg-black bg-opacity-90 flex items-center justify-center p-4"
          onClick={closeLightbox}
          onKeyDown={handleKeyDown}
          tabIndex={0}
        >
          {/* 關閉按鈕 */}
          <button
            onClick={closeLightbox}
            className="absolute top-4 right-4 z-10 p-2 text-white hover:text-gray-300"
          >
            <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* 導航按鈕 */}
          {photos.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  navigatePhoto('prev');
                }}
                className="absolute left-4 top-1/2 transform -translate-y-1/2 z-10 p-2 text-white hover:text-gray-300"
              >
                <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  navigatePhoto('next');
                }}
                className="absolute right-4 top-1/2 transform -translate-y-1/2 z-10 p-2 text-white hover:text-gray-300"
              >
                <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </>
          )}

          {/* 照片 */}
          {selectedPhoto && (
            <div className="max-w-4xl max-h-full flex flex-col" onClick={(e) => e.stopPropagation()}>
              <div className="flex-1 flex items-center justify-center">
                <img
                  src={selectedPhoto.url}
                  alt={selectedPhoto.originalName}
                  className="max-w-full max-h-full object-contain"
                />
              </div>

              {/* 照片資訊 */}
              <div className="mt-4 bg-white bg-opacity-10 backdrop-blur-sm rounded-lg p-4 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-medium">{selectedPhoto.originalName}</h3>
                    <p className="text-sm text-gray-300">
                      檔案大小: {formatFileSize(selectedPhoto.size)}
                      {selectedPhoto.uploadedAt && (
                        <span className="ml-4">
                          上傳時間: {new Date(selectedPhoto.uploadedAt).toLocaleDateString()}
                        </span>
                      )}
                    </p>
                  </div>

                  {selectedPhoto.isProfilePhoto && (
                    <div className="flex items-center text-yellow-400">
                      <svg className="h-5 w-5 mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                      <span className="text-sm">個人照片</span>
                    </div>
                  )}
                </div>

                {photos.length > 1 && (
                  <div className="mt-2 text-sm text-gray-300">
                    {currentIndex + 1} / {photos.length}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};
export { 
PhotoGallery };
export default PhotoGallery;