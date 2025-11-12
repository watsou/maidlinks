import React, { useState, useEffect } from 'react';
import { PhotoManager } from '../components/PhotoManager';
import { DocumentUpload } from '../components/DocumentUpload';
import { 
  FolderIcon, 
  PhotoIcon, 
  DocumentIcon,
  ChartBarIcon,
  Cog6ToothIcon
} from '@heroicons/react/24/outline';

interface FileStats {
  totalFiles: number;
  totalSize: number;
  byType: {
    photo: { count: number; size: number };
    document: { count: number; size: number };
  };
}

interface UploadedDocument {
  id: string;
  type: 'passport' | 'id_card' | 'work_permit' | 'certificate';
  url: string;
  filename: string;
  originalName: string;
  size: number;
  ocrData?: any;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  uploadedAt: Date;
}

export const FileManagementPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'photos' | 'documents' | 'stats'>('photos');
  const [fileStats, setFileStats] = useState<FileStats | null>(null);
  const [documents, setDocuments] = useState<{
    passport?: UploadedDocument;
    id_card?: UploadedDocument;
    work_permit?: UploadedDocument;
    certificate?: UploadedDocument;
  }>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadFileStats();
    loadDocuments();
  }, []);

  const loadFileStats = async () => {
    try {
      const response = await fetch('/api/storage/stats/overview', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setFileStats(result.data.fileManagement);
        }
      }
    } catch (error) {
      console.error('載入統計失敗:', error);
    }
  };

  const loadDocuments = async () => {
    // 這裡應該從 API 載入現有文件
    // 目前使用模擬資料
    setDocuments({});
  };

  const handleDocumentUploaded = (document: UploadedDocument) => {
    setDocuments(prev => ({
      ...prev,
      [document.type]: document
    }));
    
    // 重新載入統計
    loadFileStats();
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getVerificationStatusColor = (status: string) => {
    switch (status) {
      case 'verified':
        return 'text-green-600 bg-green-100';
      case 'rejected':
        return 'text-red-600 bg-red-100';
      case 'pending':
      default:
        return 'text-yellow-600 bg-yellow-100';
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

  const tabs = [
    { id: 'photos', name: '照片管理', icon: PhotoIcon },
    { id: 'documents', name: '文件管理', icon: DocumentIcon },
    { id: 'stats', name: '儲存統計', icon: ChartBarIcon }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 頁面標題 */}
        <div className="mb-8">
          <div className="flex items-center space-x-3">
            <FolderIcon className="h-8 w-8 text-blue-600" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900">檔案管理</h1>
              <p className="text-gray-600">管理您的照片和文件，建立完整的個人檔案</p>
            </div>
          </div>
        </div>

        {/* 標籤導航 */}
        <div className="mb-8">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${
                      activeTab === tab.id
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span>{tab.name}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* 標籤內容 */}
        <div className="space-y-8">
          {activeTab === 'photos' && (
            <div>
              <PhotoManager
                maxPhotos={10}
                editable={true}
                onPhotosChange={(photos) => {
                  console.log('照片更新:', photos);
                  loadFileStats();
                }}
              />
            </div>
          )}

          {activeTab === 'documents' && (
            <div className="space-y-8">
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">身份驗證文件</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* 護照 */}
                  <div>
                    <DocumentUpload
                      documentType="passport"
                      onDocumentUploaded={handleDocumentUploaded}
                      existingDocument={documents.passport}
                    />
                  </div>

                  {/* 身份證 */}
                  <div>
                    <DocumentUpload
                      documentType="id_card"
                      onDocumentUploaded={handleDocumentUploaded}
                      existingDocument={documents.id_card}
                    />
                  </div>

                  {/* 工作證 */}
                  <div>
                    <DocumentUpload
                      documentType="work_permit"
                      onDocumentUploaded={handleDocumentUploaded}
                      existingDocument={documents.work_permit}
                    />
                  </div>

                  {/* 證書 */}
                  <div>
                    <DocumentUpload
                      documentType="certificate"
                      onDocumentUploaded={handleDocumentUploaded}
                      existingDocument={documents.certificate}
                    />
                  </div>
                </div>
              </div>

              {/* 文件狀態總覽 */}
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">文件驗證狀態</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {Object.entries({
                    passport: '護照',
                    id_card: '身份證',
                    work_permit: '工作證',
                    certificate: '證書'
                  }).map(([type, label]) => {
                    const doc = documents[type as keyof typeof documents];
                    return (
                      <div key={type} className="text-center p-4 border rounded-lg">
                        <div className="text-sm font-medium text-gray-900">{label}</div>
                        {doc ? (
                          <div className={`mt-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getVerificationStatusColor(doc.verificationStatus)}`}>
                            {getVerificationStatusText(doc.verificationStatus)}
                          </div>
                        ) : (
                          <div className="mt-2 text-xs text-gray-500">未上傳</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'stats' && (
            <div className="space-y-6">
              {/* 儲存統計卡片 */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <FolderIcon className="h-8 w-8 text-blue-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-500">總檔案數</p>
                      <p className="text-2xl font-semibold text-gray-900">
                        {fileStats?.totalFiles || 0}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <Cog6ToothIcon className="h-8 w-8 text-green-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-500">總儲存空間</p>
                      <p className="text-2xl font-semibold text-gray-900">
                        {formatFileSize(fileStats?.totalSize || 0)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <PhotoIcon className="h-8 w-8 text-purple-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-500">照片數量</p>
                      <p className="text-2xl font-semibold text-gray-900">
                        {fileStats?.byType?.photo?.count || 0}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 詳細統計 */}
              {fileStats && (
                <div className="bg-white rounded-lg shadow p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">檔案類型分布</h3>
                  <div className="space-y-4">
                    {Object.entries(fileStats.byType).map(([type, stats]) => (
                      <div key={type} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                        <div className="flex items-center space-x-3">
                          {type === 'photo' ? (
                            <PhotoIcon className="h-6 w-6 text-blue-600" />
                          ) : (
                            <DocumentIcon className="h-6 w-6 text-green-600" />
                          )}
                          <div>
                            <p className="font-medium text-gray-900">
                              {type === 'photo' ? '照片' : '文件'}
                            </p>
                            <p className="text-sm text-gray-500">
                              {stats.count} 個檔案
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-gray-900">
                            {formatFileSize(stats.size)}
                          </p>
                          <p className="text-sm text-gray-500">
                            平均 {formatFileSize(stats.count > 0 ? stats.size / stats.count : 0)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 儲存提示 */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                <h4 className="text-lg font-medium text-blue-900 mb-2">儲存空間管理</h4>
                <div className="text-sm text-blue-800 space-y-2">
                  <p>• 照片會自動壓縮以節省儲存空間</p>
                  <p>• 文件支援 OCR 自動識別，提高驗證效率</p>
                  <p>• 所有檔案都有完整的權限控制和存取記錄</p>
                  <p>• 支援雲端儲存，確保資料安全性和可用性</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};