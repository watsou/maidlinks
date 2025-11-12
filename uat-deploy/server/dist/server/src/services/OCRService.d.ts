export interface OCRResult {
    extractedText: string;
    confidence: number;
    detectedFields: {
        name?: string;
        idNumber?: string;
        expiryDate?: string;
        issueDate?: string;
        nationality?: string;
        dateOfBirth?: string;
        employer?: string;
        institution?: string;
        grade?: string;
        licenseNumber?: string;
        address?: string;
    };
}
export interface DocumentVerificationResult {
    success: boolean;
    ocrResult?: OCRResult;
    verificationStatus: 'verified' | 'rejected' | 'pending' | 'requires_review';
    message: string;
    confidence: number;
    priority: 'low' | 'medium' | 'high' | 'urgent';
    reviewNotes?: string;
    adminReviewRequired: boolean;
}
export interface AdminReviewData {
    documentId: string;
    reviewerId: string;
    reviewStatus: 'approved' | 'rejected' | 'needs_resubmission';
    reviewNotes: string;
    reviewedAt: Date;
    confidenceOverride?: number;
}
export declare class OCRService {
    private isGoogleVisionEnabled;
    constructor();
    processDocument(filePath: string, documentType: 'passport' | 'id_card' | 'work_permit' | 'certificate' | 'diploma' | 'medical_certificate' | 'police_clearance' | 'employment_contract' | 'reference_letter' | 'training_certificate' | 'language_certificate' | 'driving_license'): Promise<DocumentVerificationResult>;
    private performGoogleVisionOCR;
    private performMockOCR;
    private generateMockOCRData;
    private calculateConfidence;
    private extractFields;
    private verifyDocumentFields;
    private getRequiredFields;
    private calculatePriority;
    private requiresAdminReview;
    private parseDate;
    batchProcessDocuments(filePaths: string[], documentType: string): Promise<DocumentVerificationResult[]>;
    submitAdminReview(reviewData: AdminReviewData): Promise<{
        success: boolean;
        message: string;
    }>;
    getDocumentsForReview(priority?: string, documentType?: string): Promise<{
        documents: Array<{
            id: string;
            userId: string;
            documentType: string;
            filename: string;
            ocrResult: OCRResult;
            priority: string;
            uploadedAt: Date;
            confidence: number;
        }>;
        total: number;
    }>;
    getSupportedDocumentTypes(): Array<{
        type: string;
        label: string;
        description: string;
        requiredFields: string[];
        priority: string;
        requiresAdminReview: boolean;
    }>;
}
export declare const ocrService: OCRService;
//# sourceMappingURL=OCRService.d.ts.map