import { OCRResult, AdminReviewData } from '../services/OCRService';
export interface Document {
    id: string;
    userId: string;
    documentType: string;
    filename: string;
    url: string;
    ocrData?: OCRResult;
    verificationStatus: 'pending' | 'verified' | 'rejected' | 'requires_review';
    priority: 'low' | 'medium' | 'high' | 'urgent';
    adminReviewRequired: boolean;
    reviewNotes?: string;
    reviewerId?: string;
    reviewedAt?: Date;
    fileSize?: number;
    mimeType?: string;
    uploadedAt: Date;
    verifiedAt?: Date;
}
export declare class DocumentModel {
    private pool;
    constructor();
    create(documentData: Omit<Document, 'id' | 'uploadedAt'>): Promise<Document>;
    findById(id: string): Promise<Document | null>;
    findByUserId(userId: string): Promise<Document[]>;
    findByVerificationStatus(status: string): Promise<Document[]>;
    findForReview(filters?: {
        priority?: string;
        documentType?: string;
        limit?: number;
        offset?: number;
    }): Promise<{
        documents: Document[];
        total: number;
    }>;
    updateVerificationStatus(id: string, status: string, reviewData?: AdminReviewData): Promise<Document | null>;
    updateOCRData(id: string, ocrData: OCRResult): Promise<Document | null>;
    delete(id: string): Promise<boolean>;
    getStatistics(): Promise<{
        totalDocuments: number;
        pendingReview: number;
        verified: number;
        rejected: number;
        byType: Record<string, number>;
        byPriority: Record<string, number>;
    }>;
    private mapRowToDocument;
}
export declare const documentModel: DocumentModel;
//# sourceMappingURL=Document.d.ts.map