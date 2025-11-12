"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.testEnhancedGeolocation = testEnhancedGeolocation;
const EnhancedGeolocationService_1 = require("./services/EnhancedGeolocationService");
const Geolocation_1 = __importDefault(require("./models/Geolocation"));
const database_1 = require("./config/database");
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
async function runEnhancedGeolocationMigration() {
    const client = await database_1.pool.connect();
    try {
        console.log('執行增強地理定位系統資料庫遷移...');
        // 讀取遷移 SQL 檔案
        const migrationPath = path_1.default.join(__dirname, 'database', 'migrations', '007_enhanced_geolocation_schema.sql');
        const migrationSQL = await promises_1.default.readFile(migrationPath, 'utf-8');
        // 執行遷移
        await client.query('BEGIN');
        await client.query(migrationSQL);
        await client.query('COMMIT');
        console.log('✅ 增強地理定位系統資料庫遷移完成');
    }
    catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ 遷移失敗:', error);
        throw error;
    }
    finally {
        client.release();
    }
}
async function testEnhancedGeolocation() {
    console.log('🧪 測試增強地理定位系統...\n');
    try {
        // 1. 執行資料庫遷移
        console.log('1. 執行資料庫遷移...');
        await runEnhancedGeolocationMigration();
        console.log('✅ 資料庫遷移完成\n');
        // 2. 測試創建地理圍欄
        console.log('2. 測試創建地理圍欄...');
        const testGeofence = await EnhancedGeolocationService_1.enhancedGeolocationService.createCustomGeofence('測試限制區域', 22.3193, // 香港緯度
        114.1694, // 香港經度
        10000, // 10公里半徑
        {
            description: '測試用的地理圍欄區域',
            alertOnEntry: true,
            alertOnExit: true,
            restrictionLevel: 'warning',
            allowedUserTypes: ['helper'],
            createdBy: 'test-admin-001'
        });
        console.log(`✅ 地理圍欄創建成功:`);
        console.log(`   - 名稱: ${testGeofence.name}`);
        console.log(`   - 類型: ${testGeofence.zoneType}`);
        console.log(`   - 中心點: ${testGeofence.centerLatitude}, ${testGeofence.centerLongitude}`);
        console.log(`   - 半徑: ${testGeofence.radiusMeters} 公尺`);
        console.log(`   - 限制級別: ${testGeofence.restrictionLevel}`);
        console.log();
        // 3. 測試位置更新和分析
        console.log('3. 測試位置更新和分析...');
        const testUserId = 'test-user-001';
        // 模擬第一個位置（香港）
        const location1 = {
            id: 'loc-001',
            userId: testUserId,
            locationType: 'gps',
            countryCode: 'HK',
            region: 'Hong Kong',
            city: 'Central',
            latitude: 22.2783,
            longitude: 114.1747,
            accuracyLevel: 'precise',
            confidenceScore: 0.95,
            accuracyRadius: 10,
            recordedAt: new Date(),
            isCurrent: true
        };
        const result1 = await EnhancedGeolocationService_1.enhancedGeolocationService.processLocationUpdate(testUserId, location1, 'user_checkin');
        console.log(`✅ 第一次位置更新完成:`);
        console.log(`   - 位置: ${result1.location.city}, ${result1.location.countryCode}`);
        console.log(`   - 準確度評估分數: ${result1.accuracyAssessment.assessmentScore.toFixed(2)}`);
        console.log(`   - 風險級別: ${result1.changeEvent.riskLevel}`);
        console.log(`   - 地理圍欄警報數量: ${result1.alerts.length}`);
        console.log();
        // 模擬第二個位置（深圳 - 快速移動）
        console.log('4. 測試快速位置變更檢測...');
        const location2 = {
            id: 'loc-002',
            userId: testUserId,
            locationType: 'gps',
            countryCode: 'CN',
            region: 'Guangdong',
            city: 'Shenzhen',
            latitude: 22.5431,
            longitude: 114.0579,
            accuracyLevel: 'precise',
            confidenceScore: 0.88,
            accuracyRadius: 15,
            recordedAt: new Date(Date.now() + 10 * 60 * 1000), // 10分鐘後
            isCurrent: true
        };
        const result2 = await EnhancedGeolocationService_1.enhancedGeolocationService.processLocationUpdate(testUserId, location2, 'automatic_update');
        console.log(`✅ 第二次位置更新完成:`);
        console.log(`   - 位置: ${result2.location.city}, ${result2.location.countryCode}`);
        console.log(`   - 與前一位置距離: ${result2.location.distanceFromPrevious?.toFixed(2)} 公里`);
        console.log(`   - 時間間隔: ${result2.location.timeFromPrevious} 分鐘`);
        console.log(`   - 風險級別: ${result2.changeEvent.riskLevel}`);
        console.log(`   - 是否顯著變更: ${result2.changeEvent.isSignificantChange}`);
        console.log();
        // 5. 測試異常位置模式檢測
        console.log('5. 測試異常位置模式檢測...');
        const anomalies = await EnhancedGeolocationService_1.enhancedGeolocationService.detectAnomalousLocationPatterns(testUserId);
        console.log(`✅ 異常模式檢測完成:`);
        console.log(`   - 是否有異常: ${anomalies.hasAnomalies}`);
        console.log(`   - 異常數量: ${anomalies.anomalies.length}`);
        if (anomalies.anomalies.length > 0) {
            console.log('   - 檢測到的異常:');
            anomalies.anomalies.forEach((anomaly, index) => {
                console.log(`     ${index + 1}. ${anomaly.type}: ${anomaly.description} (${anomaly.severity})`);
            });
        }
        if (anomalies.recommendations.length > 0) {
            console.log('   - 建議:');
            anomalies.recommendations.forEach((rec, index) => {
                console.log(`     ${index + 1}. ${rec}`);
            });
        }
        console.log();
        // 6. 測試位置分析報告
        console.log('6. 測試位置分析報告...');
        const timeRange = {
            start: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7天前
            end: new Date()
        };
        const analytics = await EnhancedGeolocationService_1.enhancedGeolocationService.getUserLocationAnalytics(testUserId, timeRange);
        console.log(`✅ 位置分析報告:`);
        console.log(`   - 總位置記錄: ${analytics.totalLocations}`);
        console.log(`   - 涉及國家數: ${analytics.uniqueCountries}`);
        console.log(`   - 涉及城市數: ${analytics.uniqueCities}`);
        console.log(`   - 平均準確度: ${analytics.averageAccuracy.toFixed(2)}`);
        console.log(`   - 移動模式:`);
        console.log(`     * 總距離: ${analytics.movementPatterns.totalDistance.toFixed(2)} 公里`);
        console.log(`     * 平均速度: ${analytics.movementPatterns.averageSpeed.toFixed(2)} km/h`);
        console.log(`     * 最高速度: ${analytics.movementPatterns.maxSpeed.toFixed(2)} km/h`);
        console.log(`     * 靜止時間: ${analytics.movementPatterns.stationaryTime.toFixed(2)} 分鐘`);
        console.log(`   - 風險評估:`);
        console.log(`     * 整體風險: ${analytics.riskAssessment.overallRisk}`);
        console.log(`     * 風險因素: ${analytics.riskAssessment.riskFactors.join(', ')}`);
        if (analytics.riskAssessment.recommendations.length > 0) {
            console.log(`     * 建議: ${analytics.riskAssessment.recommendations.join(', ')}`);
        }
        console.log();
        // 7. 測試地理圍欄狀態報告
        console.log('7. 測試地理圍欄狀態報告...');
        const geofenceReport = await EnhancedGeolocationService_1.enhancedGeolocationService.getGeofenceStatusReport();
        console.log(`✅ 地理圍欄狀態報告:`);
        console.log(`   - 總圍欄數: ${geofenceReport.totalZones}`);
        console.log(`   - 活躍圍欄數: ${geofenceReport.activeZones}`);
        console.log(`   - 總警報數: ${geofenceReport.totalAlerts}`);
        console.log(`   - 未解決警報數: ${geofenceReport.unresolvedAlerts}`);
        if (Object.keys(geofenceReport.alertsByType).length > 0) {
            console.log('   - 警報類型統計:');
            Object.entries(geofenceReport.alertsByType).forEach(([type, count]) => {
                console.log(`     * ${type}: ${count}`);
            });
        }
        if (Object.keys(geofenceReport.alertsBySeverity).length > 0) {
            console.log('   - 警報嚴重程度統計:');
            Object.entries(geofenceReport.alertsBySeverity).forEach(([severity, count]) => {
                console.log(`     * ${severity}: ${count}`);
            });
        }
        console.log();
        // 8. 測試位置變更統計
        console.log('8. 測試位置變更統計...');
        const changeStats = await Geolocation_1.default.getLocationChangeStatistics(testUserId, 30);
        console.log(`✅ 位置變更統計 (30天):`);
        console.log(`   - 總變更次數: ${changeStats.totalChanges}`);
        console.log(`   - 平均移動距離: ${changeStats.averageDistance.toFixed(2)} 公里`);
        console.log(`   - 最大移動距離: ${changeStats.maxDistance.toFixed(2)} 公里`);
        console.log(`   - 可疑變更次數: ${changeStats.suspiciousChanges}`);
        if (changeStats.frequentLocations.length > 0) {
            console.log('   - 常去地點:');
            changeStats.frequentLocations.forEach((loc, index) => {
                console.log(`     ${index + 1}. ${loc.location} (${loc.count} 次)`);
            });
        }
        if (Object.keys(changeStats.changeReasons).length > 0) {
            console.log('   - 變更原因統計:');
            Object.entries(changeStats.changeReasons).forEach(([reason, count]) => {
                console.log(`     * ${reason}: ${count}`);
            });
        }
        console.log();
        console.log('\n🎉 增強地理定位系統測試完成！');
        console.log('\n📋 功能總結:');
        console.log('✅ 位置變更歷史追蹤');
        console.log('✅ 位置準確度評估');
        console.log('✅ 地理圍欄和區域限制');
        console.log('✅ 異常位置模式檢測');
        console.log('✅ 位置分析和報告');
        console.log('✅ 風險評估和建議');
        console.log('✅ 地理圍欄警報系統');
        console.log('✅ 位置變更統計');
    }
    catch (error) {
        console.error('❌ 測試失敗:', error);
        throw error;
    }
}
// 如果直接執行此檔案
if (require.main === module) {
    testEnhancedGeolocation()
        .then(() => {
        console.log('\n測試完成，程序結束');
        process.exit(0);
    })
        .catch((error) => {
        console.error('\n測試失敗:', error);
        process.exit(1);
    });
}
//# sourceMappingURL=test-enhanced-geolocation.js.map