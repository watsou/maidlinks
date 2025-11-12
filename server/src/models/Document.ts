import { Pool } from 'pg';
import { pool } from '../config/database';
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

export class DocumentModel {
  private pool: Pool;

  constructor() {
    this.pool = pool;
  }

  async create(documentData: Omit<Document, 'id' | 'uploadedAt'>): Promise<Document> {
    const query = `
      INSERT INTO documents (
        user_id, document_type, filename, url, ocr_data, 
        verification_status, priority, admin_review_required,
        review_notes, file_size, mime_type
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *
    `;

    const values = [
      documentData.userId,
      documentData.documentType,
      documentData.filename,
      documentData.url,
      JSON.stringify(documentData.ocrData),
      documentData.verificationStatus,
      documentData.priority,
      documentData.adminReviewRequired,
      documentData.reviewNotes,
      documentData.fileSize,
      documentData.mimeType
    ];

    const result = await this.pool.query(query, values);
    return this.mapRowToDocument(result.rows[0]);
  }

  async findById(id: string): Promise<Document | null> {
    const query = 'SELECT * FROM documents WHERE id = $1';
    const result = await this.pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToDocument(result.rows[0]);
  }

  async findByUserId(userId: string): Promise<Document[]> {
    const query = `
      SELECT * FROM documents 
      WHERE user_id = $1 
      ORDER BY uploaded_at DESC
    `;
    const result = await this.pool.query(query, [userId]);
    
    return result.rows.map(row => this.mapRowToDocument(row));
  }

  async findByVerificationStatus(status: string): Promise<Document[]> {
    const query = `
      SELECT * FROM documents 
      WHERE verification_status = $1 
      ORDER BY priority DESC, uploaded_at ASC
    `;
    const result = await this.pool.query(query, [status]);
    
    return result.rows.map(row => this.mapRowToDocument(row));
  }

  async findForReview(filters: {
    priority?: string;
    documentType?: string;
    limit?: number;
    offset?: number;
  } = {}): Promise<{ documents: Document[]; total: number }> {
    // 使用視圖來簡化查詢
    let query = `
      SELECT * FROM pending_reviews
      WHERE 1=1
    `;
    
    const values: any[] = [];
    let paramCount = 0;

    if (filters.priority) {
      paramCount++;
      query += ` AND priority = $${paramCount}`;
      values.push(filters.priority);
    }

    if (filters.documentType) {
      paramCount++;
      query += ` AND document_type = $${paramCount}`;
      values.push(filters.documentType);
    }

    // 獲取總數
    const countQuery = query.replace('SELECT *', 'SELECT COUNT(*)');
    const countResult = await this.pool.query(countQuery, values);
    const total = parseInt(countResult.rows[0].count);

    // 添加分頁（排序已在視圖中定義）
    if (filters.limit) {
      paramCount++;
      query += ` LIMIT $${paramCount}`;
      values.push(filters.limit);
    }

    if (filters.offset) {
      paramCount++;
      query += ` OFFSET $${paramCount}`;
      values.push(filters.offset);
    }

    const result = await this.pool.query(query, values);
    const documents = result.rows.map(row => this.mapRowToDocument(row));

    return { documents, total };
  }

  async updateVerificationStatus(
    id: string, 
    status: string, 
    reviewData?: AdminReviewData
  ): Promise<Document | null> {
    let query = `
      UPDATE documents 
      SET verification_status = $1, verified_at = $2
    `;
    let values: any[] = [status, status === 'verified' ? new Date() : null];
    let paramCount = 2;

    if (reviewData) {
      paramCount++;
      query += `, reviewer_id = $${paramCount}`;
      values.push(reviewData.reviewerId);

      paramCount++;
      query += `, review_notes = $${paramCount}`;
      values.push(reviewData.reviewNotes);

      paramCount++;
      query += `, reviewed_at = $${paramCount}`;
      values.push(reviewData.reviewedAt);

      if (reviewData.confidenceOverride !== undefined) {
        paramCount++;
        query += `, ocr_data = jsonb_set(ocr_data, '{confidence}', $${paramCount})`;
        values.push(JSON.stringify(reviewData.confidenceOverride));
      }
    }

    paramCount++;
    query += ` WHERE id = $${paramCount} RETURNING *`;
    values.push(id);

    const result = await this.pool.query(query, values);
    
    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToDocument(result.rows[0]);
  }

  async updateOCRData(id: string, ocrData: OCRResult): Promise<Document | null> {
    const query = `
      UPDATE documents 
      SET ocr_data = $1 
      WHERE id = $2 
      RETURNING *
    `;
    
    const result = await this.pool.query(query, [JSON.stringify(ocrData), id]);
    
    if (result.rows.length === 0) {
      return null;
    }

    return this.mapRowToDocument(result.rows[0]);
  }

  async delete(id: string): Promise<boolean> {
    const query = 'DELETE FROM documents WHERE id = $1';
    const result = await this.pool.query(query, [id]);
    
    return result.rowCount > 0;
  }

  async getStatistics(): Promise<{
    totalDocuments: number;
    pendingReview: number;
    verified: number;
    rejected: number;
    byType: Record<string, number>;
    byPriority: Record<string, number>;
  }> {
    const queries = [
      'SELECT COUNT(*) as total FROM documents',
      'SELECT COUNT(*) as pending FROM documents WHERE verification_status IN (\'pending\', \'requires_review\')',
      'SELECT COUNT(*) as verified FROM documents WHERE verification_status = \'verified\'',
      'SELECT COUNT(*) as rejected FROM documents WHERE verification_status = \'rejected\'',
      'SELECT document_type, COUNT(*) as count FROM documents GROUP BY document_type',
      'SELECT priority, COUNT(*) as count FROM documents GROUP BY priority'
    ];

    const results = await Promise.all(
      queries.map(query => this.pool.query(query))
    );

    const byType: Record<string, number> = {};
    results[4].rows.forEach(row => {
      byType[row.document_type] = parseInt(row.count);
    });

    const byPriority: Record<string, number> = {};
    results[5].rows.forEach(row => {
      byPriority[row.priority] = parseInt(row.count);
    });

    return {
      totalDocuments: parseInt(results[0].rows[0].total),
      pendingReview: parseInt(results[1].rows[0].pending),
      verified: parseInt(results[2].rows[0].verified),
      rejected: parseInt(results[3].rows[0].rejected),
      byType,
      byPriority
    };
  }

  private mapRowToDocument(row: any): Document {
    return {
      id: row.id,
      userId: row.user_id,
      documentType: row.document_type,
      filename: row.filename,
      url: row.url,
      ocrData: row.ocr_data ? JSON.parse(row.ocr_data) : undefined,
      verificationStatus: row.verification_status,
      priority: row.priority || 'medium',
      adminReviewRequired: row.admin_review_required || false,
      reviewNotes: row.review_notes,
      reviewerId: row.reviewer_id,
      reviewedAt: row.reviewed_at,
      fileSize: row.file_size,
      mimeType: row.mime_type,
      uploadedAt: row.uploaded_at,
      verifiedAt: row.verified_at
    };
  }
}

export const documentModel = new DocumentModel();