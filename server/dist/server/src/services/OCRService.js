"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ocrService = exports.OCRService = void 0;
// import { ImageAnnotatorClient } from '@google-cloud/vision';
const path_1 = __importDefault(require("path"));
class OCRService {
    constructor() {
        this.isGoogleVisionEnabled = !!process.env.GOOGLE_APPLICATION_CREDENTIALS;
        if (this.isGoogleVisionEnabled) {
            try {
                // this.visionClient = new ImageAnnotatorClient();
                console.warn('Google Vision API 暫時停用，使用模擬 OCR');
                this.isGoogleVisionEnabled = false;
            }
            catch (error) {
                console.warn('Google Vision API 初始化失敗，將使用模擬 OCR:', error);
                this.isGoogleVisionEnabled = false;
            }
        }
    }
    async processDocument(filePath, documentType) {
        try {
            let ocrResult;
            if (this.isGoogleVisionEnabled) {
                ocrResult = await this.performGoogleVisionOCR(filePath);
            }
            else {
                ocrResult = await this.performMockOCR(filePath, documentType);
            }
            const verificationResult = this.verifyDocumentFields(ocrResult, documentType);
            const priority = this.calculatePriority(ocrResult, documentType, verificationResult);
            const adminReviewRequired = this.requiresAdminReview(ocrResult, documentType, verificationResult);
            return {
                success: true,
                ocrResult,
                verificationStatus: verificationResult.isValid ?
                    (adminReviewRequired ? 'requires_review' : 'verified') : 'pending',
                message: verificationResult.message,
                confidence: ocrResult.confidence,
                priority,
                adminReviewRequired
            };
        }
        catch (error) {
            console.error('OCR 處理錯誤:', error);
            return {
                success: false,
                verificationStatus: 'rejected',
                message: 'OCR 處理失敗',
                confidence: 0,
                priority: 'high',
                adminReviewRequired: true
            };
        }
    }
    async performGoogleVisionOCR(filePath) {
        // Google Vision API 暫時停用
        console.log('使用 Google Vision API 處理:', filePath);
        throw new Error('Google Vision API 暫時停用');
    }
    async performMockOCR(_filePath, documentType) {
        // 模擬 OCR 處理，用於開發和測試
        await new Promise(resolve => setTimeout(resolve, 1000)); // 模擬處理時間
        const mockData = this.generateMockOCRData(documentType);
        return {
            extractedText: mockData.text,
            confidence: 0.85,
            detectedFields: mockData.fields
        };
    }
    generateMockOCRData(documentType) {
        const mockDataMap = {
            passport: {
                text: 'PASSPORT\nRepublic of the Philippines\nSurname: DELA CRUZ\nGiven Names: MARIA SANTOS\nNationality: FILIPINO\nDate of Birth: 15 JAN 1990\nPlace of Birth: MANILA\nPassport No: P1234567A\nDate of Issue: 01 JAN 2020\nDate of Expiry: 01 JAN 2030',
                fields: {
                    name: 'MARIA SANTOS DELA CRUZ',
                    idNumber: 'P1234567A',
                    nationality: 'FILIPINO',
                    dateOfBirth: '15 JAN 1990',
                    issueDate: '01 JAN 2020',
                    expiryDate: '01 JAN 2030'
                }
            },
            id_card: {
                text: 'NATIONAL ID\nRepublic of the Philippines\nName: JUAN DELA CRUZ\nID Number: 1234-5678-9012\nDate of Birth: 01/01/1985\nPlace of Birth: QUEZON CITY\nDate Issued: 15/06/2021',
                fields: {
                    name: 'JUAN DELA CRUZ',
                    idNumber: '1234-5678-9012',
                    dateOfBirth: '01/01/1985',
                    issueDate: '15/06/2021'
                }
            },
            work_permit: {
                text: 'WORK PERMIT\nHong Kong Immigration Department\nPermit No: WP123456789\nName: MARIA SANTOS\nNationality: FILIPINO\nValid From: 01/01/2023\nValid Until: 31/12/2025\nEmployer: ABC COMPANY LIMITED',
                fields: {
                    name: 'MARIA SANTOS',
                    idNumber: 'WP123456789',
                    nationality: 'FILIPINO',
                    issueDate: '01/01/2023',
                    expiryDate: '31/12/2025',
                    employer: 'ABC COMPANY LIMITED'
                }
            },
            certificate: {
                text: 'CERTIFICATE OF TRAINING\nDomestic Helper Training Institute\nThis certifies that MARIA DELA CRUZ\nhas successfully completed the\nDomestic Helper Training Course\nDate: 15/12/2022\nCertificate No: DHT-2022-001234',
                fields: {
                    name: 'MARIA DELA CRUZ',
                    idNumber: 'DHT-2022-001234',
                    issueDate: '15/12/2022',
                    institution: 'Domestic Helper Training Institute'
                }
            },
            diploma: {
                text: 'DIPLOMA\nUniversity of the Philippines\nThis is to certify that\nMARIA SANTOS DELA CRUZ\nhas fulfilled all requirements for the degree of\nBACHELOR OF SCIENCE IN NURSING\nGiven this 15th day of May, 2015\nCum Laude\nStudent ID: 2011-12345',
                fields: {
                    name: 'MARIA SANTOS DELA CRUZ',
                    idNumber: '2011-12345',
                    issueDate: '15/05/2015',
                    institution: 'University of the Philippines',
                    grade: 'Cum Laude'
                }
            },
            medical_certificate: {
                text: 'MEDICAL CERTIFICATE\nSt. Luke\'s Medical Center\nThis is to certify that\nMARIA DELA CRUZ\nhas undergone medical examination\nand is found to be in good health\nFit for domestic work\nDate: 01/03/2023\nDr. John Smith, MD\nLicense No: MD-12345',
                fields: {
                    name: 'MARIA DELA CRUZ',
                    licenseNumber: 'MD-12345',
                    issueDate: '01/03/2023',
                    institution: 'St. Luke\'s Medical Center'
                }
            },
            police_clearance: {
                text: 'POLICE CLEARANCE CERTIFICATE\nPhilippine National Police\nThis is to certify that\nMARIA SANTOS DELA CRUZ\nhas no criminal record\nDate of Birth: 15/01/1990\nIssued: 10/02/2023\nValid Until: 10/02/2024\nClearance No: PNC-2023-001234',
                fields: {
                    name: 'MARIA SANTOS DELA CRUZ',
                    idNumber: 'PNC-2023-001234',
                    dateOfBirth: '15/01/1990',
                    issueDate: '10/02/2023',
                    expiryDate: '10/02/2024',
                    institution: 'Philippine National Police'
                }
            },
            employment_contract: {
                text: 'EMPLOYMENT CONTRACT\nEmployer: ABC FAMILY\nEmployee: MARIA DELA CRUZ\nPosition: Domestic Helper\nSalary: HK$4,630 per month\nContract Period: 2 years\nStart Date: 01/04/2023\nEnd Date: 31/03/2025\nContract No: EC-2023-001',
                fields: {
                    name: 'MARIA DELA CRUZ',
                    idNumber: 'EC-2023-001',
                    employer: 'ABC FAMILY',
                    issueDate: '01/04/2023',
                    expiryDate: '31/03/2025'
                }
            },
            reference_letter: {
                text: 'REFERENCE LETTER\nTo Whom It May Concern\nThis is to certify that MARIA SANTOS\nworked as a domestic helper in our household\nfrom January 2020 to December 2022\nShe is honest, reliable and hardworking\nWe highly recommend her services\nMrs. Jane Wong\nContact: +852-9876-5432\nDate: 15/01/2023',
                fields: {
                    name: 'MARIA SANTOS',
                    employer: 'Mrs. Jane Wong',
                    issueDate: '15/01/2023'
                }
            },
            training_certificate: {
                text: 'TRAINING CERTIFICATE\nHong Kong Domestic Helper Training Center\nThis certifies that MARIA DELA CRUZ\nhas successfully completed\nAdvanced Childcare Training Course\n40 hours of training\nGrade: Excellent\nCertificate No: TC-2023-456\nDate: 20/02/2023',
                fields: {
                    name: 'MARIA DELA CRUZ',
                    idNumber: 'TC-2023-456',
                    issueDate: '20/02/2023',
                    institution: 'Hong Kong Domestic Helper Training Center',
                    grade: 'Excellent'
                }
            },
            language_certificate: {
                text: 'ENGLISH PROFICIENCY CERTIFICATE\nBritish Council\nThis is to certify that\nMARIA SANTOS DELA CRUZ\nhas achieved IELTS Overall Band Score: 6.5\nListening: 6.0, Reading: 7.0\nWriting: 6.0, Speaking: 7.0\nTest Date: 15/03/2023\nCertificate No: IELTS-2023-789',
                fields: {
                    name: 'MARIA SANTOS DELA CRUZ',
                    idNumber: 'IELTS-2023-789',
                    issueDate: '15/03/2023',
                    institution: 'British Council',
                    grade: '6.5'
                }
            },
            driving_license: {
                text: 'DRIVING LICENSE\nLand Transportation Office\nLicense No: N01-12-345678\nName: MARIA DELA CRUZ\nAddress: 123 Main St, Manila\nDate of Birth: 15/01/1990\nIssue Date: 01/06/2023\nExpiry Date: 01/06/2028\nRestrictions: None',
                fields: {
                    name: 'MARIA DELA CRUZ',
                    idNumber: 'N01-12-345678',
                    dateOfBirth: '15/01/1990',
                    issueDate: '01/06/2023',
                    expiryDate: '01/06/2028',
                    address: '123 Main St, Manila',
                    institution: 'Land Transportation Office'
                }
            }
        };
        return mockDataMap[documentType] || mockDataMap.certificate;
    }
    calculateConfidence(detections) {
        if (!detections || detections.length === 0)
            return 0;
        let totalConfidence = 0;
        let count = 0;
        detections.forEach(detection => {
            if (detection.confidence !== undefined) {
                totalConfidence += detection.confidence;
                count++;
            }
        });
        return count > 0 ? totalConfidence / count : 0.8; // 預設信心度
    }
    extractFields(text) {
        const fields = {};
        // 姓名提取
        const namePatterns = [
            /(?:Name|姓名|Surname|Given Names?):\s*([A-Z\s]+)/i,
            /([A-Z]{2,}\s+[A-Z]{2,}(?:\s+[A-Z]{2,})?)/
        ];
        for (const pattern of namePatterns) {
            const match = text.match(pattern);
            if (match) {
                fields.name = match[1].trim();
                break;
            }
        }
        // 證件號碼提取
        const idPatterns = [
            /(?:Passport No|ID Number|Permit No|Certificate No):\s*([A-Z0-9\-]+)/i,
            /([A-Z]\d{7}[A-Z])/, // 護照格式
            /(\d{4}-\d{4}-\d{4})/, // 身份證格式
            /([A-Z]{2}\d{9})/ // 工作證格式
        ];
        for (const pattern of idPatterns) {
            const match = text.match(pattern);
            if (match) {
                fields.idNumber = match[1].trim();
                break;
            }
        }
        // 日期提取
        const datePatterns = [
            /(?:Date of Birth|出生日期):\s*(\d{1,2}[\s\/\-]\w{3}[\s\/\-]\d{4}|\d{1,2}\/\d{1,2}\/\d{4})/i,
            /(?:Date of Issue|發證日期):\s*(\d{1,2}[\s\/\-]\w{3}[\s\/\-]\d{4}|\d{1,2}\/\d{1,2}\/\d{4})/i,
            /(?:Date of Expiry|Valid Until|到期日期):\s*(\d{1,2}[\s\/\-]\w{3}[\s\/\-]\d{4}|\d{1,2}\/\d{1,2}\/\d{4})/i
        ];
        const dobMatch = text.match(datePatterns[0]);
        if (dobMatch)
            fields.dateOfBirth = dobMatch[1].trim();
        const issueMatch = text.match(datePatterns[1]);
        if (issueMatch)
            fields.issueDate = issueMatch[1].trim();
        const expiryMatch = text.match(datePatterns[2]);
        if (expiryMatch)
            fields.expiryDate = expiryMatch[1].trim();
        // 國籍提取
        const nationalityMatch = text.match(/(?:Nationality|國籍):\s*([A-Z]+)/i);
        if (nationalityMatch) {
            fields.nationality = nationalityMatch[1].trim();
        }
        return fields;
    }
    verifyDocumentFields(ocrResult, documentType) {
        const { detectedFields, confidence } = ocrResult;
        // 基本信心度檢查
        if (confidence < 0.6) {
            return {
                isValid: false,
                message: '文件圖片不夠清晰，請重新上傳'
            };
        }
        // 必要欄位檢查
        const requiredFields = this.getRequiredFields(documentType);
        const missingFields = requiredFields.filter(field => !detectedFields[field]);
        if (missingFields.length > 0) {
            return {
                isValid: false,
                message: `缺少必要資訊: ${missingFields.join(', ')}`
            };
        }
        // 日期有效性檢查
        if (detectedFields.expiryDate) {
            const expiryDate = this.parseDate(detectedFields.expiryDate);
            if (expiryDate && expiryDate < new Date()) {
                return {
                    isValid: false,
                    message: '文件已過期'
                };
            }
        }
        return {
            isValid: true,
            message: '文件驗證成功'
        };
    }
    getRequiredFields(documentType) {
        const fieldMap = {
            passport: ['name', 'idNumber', 'nationality'],
            id_card: ['name', 'idNumber'],
            work_permit: ['name', 'idNumber', 'expiryDate'],
            certificate: ['name', 'idNumber'],
            diploma: ['name', 'institution'],
            medical_certificate: ['name', 'institution'],
            police_clearance: ['name', 'idNumber', 'expiryDate'],
            employment_contract: ['name', 'employer'],
            reference_letter: ['name', 'employer'],
            training_certificate: ['name', 'institution'],
            language_certificate: ['name', 'institution', 'grade'],
            driving_license: ['name', 'idNumber', 'expiryDate']
        };
        return fieldMap[documentType] || ['name'];
    }
    calculatePriority(ocrResult, documentType, verificationResult) {
        // 緊急優先級：重要文件且信心度很低
        if (['passport', 'work_permit', 'police_clearance'].includes(documentType) && ocrResult.confidence < 0.5) {
            return 'urgent';
        }
        // 高優先級：重要文件或驗證失敗
        if (['passport', 'work_permit', 'medical_certificate', 'police_clearance'].includes(documentType) || !verificationResult.isValid) {
            return 'high';
        }
        // 中優先級：一般證書文件
        if (['diploma', 'training_certificate', 'language_certificate'].includes(documentType)) {
            return 'medium';
        }
        // 低優先級：其他文件
        return 'low';
    }
    requiresAdminReview(ocrResult, documentType, verificationResult) {
        // 總是需要人工審核的文件類型
        const alwaysReviewTypes = ['passport', 'work_permit', 'police_clearance', 'medical_certificate'];
        if (alwaysReviewTypes.includes(documentType)) {
            return true;
        }
        // 信心度過低需要審核
        if (ocrResult.confidence < 0.7) {
            return true;
        }
        // 驗證失敗需要審核
        if (!verificationResult.isValid) {
            return true;
        }
        // 缺少關鍵欄位需要審核
        const requiredFields = this.getRequiredFields(documentType);
        const missingFields = requiredFields.filter(field => !ocrResult.detectedFields[field]);
        if (missingFields.length > 0) {
            return true;
        }
        return false;
    }
    parseDate(dateString) {
        try {
            // 處理不同的日期格式
            const formats = [
                /(\d{1,2})[\s\/\-](\w{3})[\s\/\-](\d{4})/, // 15 JAN 1990
                /(\d{1,2})\/(\d{1,2})\/(\d{4})/, // 15/01/1990
                /(\d{4})-(\d{1,2})-(\d{1,2})/ // 1990-01-15
            ];
            for (const format of formats) {
                const match = dateString.match(format);
                if (match) {
                    if (format === formats[0]) {
                        // 月份名稱格式
                        const monthMap = {
                            'JAN': 0, 'FEB': 1, 'MAR': 2, 'APR': 3, 'MAY': 4, 'JUN': 5,
                            'JUL': 6, 'AUG': 7, 'SEP': 8, 'OCT': 9, 'NOV': 10, 'DEC': 11
                        };
                        const day = parseInt(match[1]);
                        const month = monthMap[match[2].toUpperCase()];
                        const year = parseInt(match[3]);
                        return new Date(year, month, day);
                    }
                    else if (format === formats[1]) {
                        // DD/MM/YYYY 格式
                        const day = parseInt(match[1]);
                        const month = parseInt(match[2]) - 1;
                        const year = parseInt(match[3]);
                        return new Date(year, month, day);
                    }
                    else {
                        // YYYY-MM-DD 格式
                        const year = parseInt(match[1]);
                        const month = parseInt(match[2]) - 1;
                        const day = parseInt(match[3]);
                        return new Date(year, month, day);
                    }
                }
            }
            return null;
        }
        catch {
            return null;
        }
    }
    async batchProcessDocuments(filePaths, documentType) {
        const results = [];
        for (const filePath of filePaths) {
            try {
                const result = await this.processDocument(filePath, documentType);
                results.push(result);
            }
            catch (error) {
                results.push({
                    success: false,
                    verificationStatus: 'rejected',
                    message: `處理檔案 ${path_1.default.basename(filePath)} 失敗`,
                    confidence: 0,
                    priority: 'high',
                    adminReviewRequired: true
                });
            }
        }
        return results;
    }
    async submitAdminReview(reviewData) {
        try {
            // 導入 Document 模型
            const { documentModel } = await Promise.resolve().then(() => __importStar(require('../models/Document')));
            // 根據審核狀態決定新的驗證狀態
            let newStatus;
            switch (reviewData.reviewStatus) {
                case 'approved':
                    newStatus = 'verified';
                    break;
                case 'rejected':
                    newStatus = 'rejected';
                    break;
                case 'needs_resubmission':
                    newStatus = 'pending';
                    break;
                default:
                    newStatus = 'pending';
            }
            // 更新文件狀態
            const updatedDocument = await documentModel.updateVerificationStatus(reviewData.documentId, newStatus, reviewData);
            if (!updatedDocument) {
                return {
                    success: false,
                    message: '找不到指定的文件'
                };
            }
            return {
                success: true,
                message: '審核結果已提交'
            };
        }
        catch (error) {
            console.error('提交審核結果錯誤:', error);
            return {
                success: false,
                message: '提交審核結果失敗'
            };
        }
    }
    async getDocumentsForReview(priority, documentType) {
        try {
            // 導入 Document 模型
            const { documentModel } = await Promise.resolve().then(() => __importStar(require('../models/Document')));
            const result = await documentModel.findForReview({
                priority,
                documentType,
                limit: 50 // 限制返回數量
            });
            const documents = result.documents.map(doc => ({
                id: doc.id,
                userId: doc.userId,
                documentType: doc.documentType,
                filename: doc.filename,
                ocrResult: doc.ocrData || {
                    extractedText: '',
                    confidence: 0,
                    detectedFields: {}
                },
                priority: doc.priority,
                uploadedAt: doc.uploadedAt,
                confidence: doc.ocrData?.confidence || 0
            }));
            return {
                documents,
                total: result.total
            };
        }
        catch (error) {
            console.error('獲取審核文件錯誤:', error);
            // 如果資料庫查詢失敗，返回模擬資料
            const mockDocuments = [
                {
                    id: 'doc-001',
                    userId: 'user-001',
                    documentType: 'passport',
                    filename: 'passport_001.jpg',
                    ocrResult: {
                        extractedText: 'PASSPORT...',
                        confidence: 0.65,
                        detectedFields: {
                            name: 'MARIA SANTOS',
                            idNumber: 'P1234567A',
                            nationality: 'FILIPINO'
                        }
                    },
                    priority: 'high',
                    uploadedAt: new Date(),
                    confidence: 0.65
                }
            ];
            return {
                documents: mockDocuments,
                total: mockDocuments.length
            };
        }
    }
    getSupportedDocumentTypes() {
        return [
            {
                type: 'passport',
                label: '護照',
                description: '支援各國護照的 OCR 識別',
                requiredFields: ['name', 'idNumber', 'nationality'],
                priority: 'high',
                requiresAdminReview: true
            },
            {
                type: 'id_card',
                label: '身份證',
                description: '支援身份證的 OCR 識別',
                requiredFields: ['name', 'idNumber'],
                priority: 'medium',
                requiresAdminReview: false
            },
            {
                type: 'work_permit',
                label: '工作證',
                description: '支援工作許可證的 OCR 識別',
                requiredFields: ['name', 'idNumber', 'expiryDate'],
                priority: 'high',
                requiresAdminReview: true
            },
            {
                type: 'certificate',
                label: '一般證書',
                description: '支援各類證書的 OCR 識別',
                requiredFields: ['name', 'idNumber'],
                priority: 'low',
                requiresAdminReview: false
            },
            {
                type: 'diploma',
                label: '學歷證書',
                description: '支援學位證書、畢業證書的 OCR 識別',
                requiredFields: ['name', 'institution'],
                priority: 'medium',
                requiresAdminReview: false
            },
            {
                type: 'medical_certificate',
                label: '健康證明',
                description: '支援醫療健康證明的 OCR 識別',
                requiredFields: ['name', 'institution'],
                priority: 'high',
                requiresAdminReview: true
            },
            {
                type: 'police_clearance',
                label: '無犯罪記錄證明',
                description: '支援警察局開具的無犯罪記錄證明',
                requiredFields: ['name', 'idNumber', 'expiryDate'],
                priority: 'high',
                requiresAdminReview: true
            },
            {
                type: 'employment_contract',
                label: '僱傭合約',
                description: '支援僱傭合約文件的 OCR 識別',
                requiredFields: ['name', 'employer'],
                priority: 'medium',
                requiresAdminReview: false
            },
            {
                type: 'reference_letter',
                label: '推薦信',
                description: '支援僱主推薦信的 OCR 識別',
                requiredFields: ['name', 'employer'],
                priority: 'low',
                requiresAdminReview: false
            },
            {
                type: 'training_certificate',
                label: '培訓證書',
                description: '支援專業培訓證書的 OCR 識別',
                requiredFields: ['name', 'institution'],
                priority: 'medium',
                requiresAdminReview: false
            },
            {
                type: 'language_certificate',
                label: '語言證書',
                description: '支援語言能力證書的 OCR 識別',
                requiredFields: ['name', 'institution', 'grade'],
                priority: 'medium',
                requiresAdminReview: false
            },
            {
                type: 'driving_license',
                label: '駕駛執照',
                description: '支援駕駛執照的 OCR 識別',
                requiredFields: ['name', 'idNumber', 'expiryDate'],
                priority: 'low',
                requiresAdminReview: false
            }
        ];
    }
}
exports.OCRService = OCRService;
exports.ocrService = new OCRService();
//# sourceMappingURL=OCRService.js.map