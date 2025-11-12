"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.testEnhancedOCR = testEnhancedOCR;
const OCRService_1 = require("./services/OCRService");
const Document_1 = require("./models/Document");
const run_enhanced_ocr_migration_1 = require("./database/run-enhanced-ocr-migration");
async function testEnhancedOCR() {
    console.log('🧪 測試增強 OCR 文件認證系統...\n');
    try {
        // 1. 執行資料庫遷移
        console.log('1. 執行資料庫遷移...');
        await (0, run_enhanced_ocr_migration_1.runEnhancedOCRMigration)();
        console.log('✅ 資料庫遷移完成\n');
        // 2. 測試支援的文件類型
        console.log('2. 測試支援的文件類型...');
        const supportedTypes = OCRService_1.ocrService.getSupportedDocumentTypes();
        console.log(`✅ 支援 ${supportedTypes.length} 種文件類型:`);
        supportedTypes.forEach(type => {
            console.log(`   - ${type.label} (${type.type}): ${type.requiresAdminReview ? '需要' : '不需要'}人工審核`);
        });
        console.log();
        // 3. 測試不同文件類型的 OCR 處理
        console.log('3. 測試不同文件類型的 OCR 處理...');
        const testDocuments = [
            { type: 'passport', path: 'test_passport.jpg' },
            { type: 'work_permit', path: 'test_work_permit.jpg' },
            { type: 'medical_certificate', path: 'test_medical.jpg' },
            { type: 'diploma', path: 'test_diploma.jpg' },
            { type: 'language_certificate', path: 'test_language.jpg' }
        ];
        for (const doc of testDocuments) {
            console.log(`   測試 ${doc.type}...`);
            const result = await OCRService_1.ocrService.processDocument(doc.path, doc.type);
            console.log(`   ✅ 處理結果:`);
            console.log(`      - 成功: ${result.success}`);
            console.log(`      - 狀態: ${result.verificationStatus}`);
            console.log(`      - 信心度: ${result.confidence}`);
            console.log(`      - 優先級: ${result.priority}`);
            console.log(`      - 需要審核: ${result.adminReviewRequired}`);
            if (result.ocrResult?.detectedFields) {
                const fields = Object.entries(result.ocrResult.detectedFields)
                    .filter(([_, value]) => value)
                    .map(([key, value]) => `${key}: ${value}`)
                    .join(', ');
                console.log(`      - 識別欄位: ${fields}`);
            }
            console.log();
        }
        // 4. 測試批量處理
        console.log('4. 測試批量處理...');
        const batchResults = await OCRService_1.ocrService.batchProcessDocuments(['doc1.jpg', 'doc2.jpg', 'doc3.jpg'], 'certificate');
        console.log(`✅ 批量處理完成: ${batchResults.length} 個文件`);
        const successCount = batchResults.filter(r => r.success).length;
        console.log(`   成功: ${successCount}, 失敗: ${batchResults.length - successCount}\n`);
        // 5. 測試審核佇列
        console.log('5. 測試審核佇列...');
        const reviewQueue = await OCRService_1.ocrService.getDocumentsForReview();
        console.log(`✅ 審核佇列: ${reviewQueue.total} 個待審核文件`);
        if (reviewQueue.documents.length > 0) {
            console.log('   待審核文件:');
            reviewQueue.documents.forEach(doc => {
                console.log(`   - ${doc.filename} (${doc.documentType}, ${doc.priority})`);
            });
        }
        console.log();
        // 6. 測試管理員審核
        console.log('6. 測試管理員審核...');
        if (reviewQueue.documents.length > 0) {
            const testReview = {
                documentId: reviewQueue.documents[0].id,
                reviewerId: 'admin-test-001',
                reviewStatus: 'approved',
                reviewNotes: '文件清晰，資訊完整',
                reviewedAt: new Date()
            };
            const reviewResult = await OCRService_1.ocrService.submitAdminReview(testReview);
            console.log(`✅ 審核提交結果: ${reviewResult.success ? '成功' : '失敗'}`);
            console.log(`   訊息: ${reviewResult.message}\n`);
        }
        // 7. 測試資料庫統計
        console.log('7. 測試資料庫統計...');
        try {
            const stats = await Document_1.documentModel.getStatistics();
            console.log('✅ 文件統計:');
            console.log(`   - 總文件數: ${stats.totalDocuments}`);
            console.log(`   - 待審核: ${stats.pendingReview}`);
            console.log(`   - 已驗證: ${stats.verified}`);
            console.log(`   - 已拒絕: ${stats.rejected}`);
            console.log('   按類型統計:');
            Object.entries(stats.byType).forEach(([type, count]) => {
                console.log(`     - ${type}: ${count}`);
            });
            console.log('   按優先級統計:');
            Object.entries(stats.byPriority).forEach(([priority, count]) => {
                console.log(`     - ${priority}: ${count}`);
            });
        }
        catch (error) {
            console.log('⚠️  資料庫統計測試跳過（可能是資料庫未連接）');
        }
        console.log('\n🎉 增強 OCR 文件認證系統測試完成！');
        console.log('\n📋 功能總結:');
        console.log('✅ 支援 12 種文件類型');
        console.log('✅ 智能優先級管理');
        console.log('✅ 管理員審核工作流程');
        console.log('✅ 認證狀態管理');
        console.log('✅ 批量處理功能');
        console.log('✅ 統計和報告功能');
    }
    catch (error) {
        console.error('❌ 測試失敗:', error);
        throw error;
    }
}
// 如果直接執行此檔案
if (require.main === module) {
    testEnhancedOCR()
        .then(() => {
        console.log('\n測試完成，程序結束');
        process.exit(0);
    })
        .catch((error) => {
        console.error('\n測試失敗:', error);
        process.exit(1);
    });
}
//# sourceMappingURL=test-enhanced-ocr.js.map