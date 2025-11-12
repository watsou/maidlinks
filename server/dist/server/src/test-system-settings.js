"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.testSystemSettings = testSystemSettings;
const SystemSettingsService_1 = require("./services/SystemSettingsService");
async function testSystemSettings() {
    console.log('🧪 Testing System Settings Service...');
    const service = new SystemSettingsService_1.SystemSettingsService();
    try {
        // Initialize default settings
        console.log('\n1. Initializing default settings...');
        await service.initializeDefaultSettings();
        // Test getting all settings
        console.log('\n2. Testing get all settings...');
        const allSettings = await service.getAllSettings();
        console.log(`Found ${allSettings.length} settings`);
        // Test getting settings by category
        console.log('\n3. Testing get settings by category...');
        const websiteSettings = await service.getSettingsByCategory('website');
        console.log(`Website settings: ${websiteSettings.length}`);
        // Test getting a specific setting
        console.log('\n4. Testing get specific setting...');
        const siteName = await service.getSetting('site_name');
        console.log(`Site name: ${siteName}`);
        // Test updating a setting
        console.log('\n5. Testing update setting...');
        await service.updateSetting('site_name', 'MaidLinks Updated', 'test-user');
        const updatedSiteName = await service.getSetting('site_name');
        console.log(`Updated site name: ${updatedSiteName}`);
        // Test creating a new setting
        console.log('\n6. Testing create new setting...');
        await service.createSetting({
            key: 'test_setting',
            value: 'test_value',
            category: 'general',
            description: 'Test setting for verification',
            dataType: 'string',
            isPublic: false
        });
        const testSetting = await service.getSetting('test_setting');
        console.log(`Test setting: ${testSetting}`);
        // Test moderation rules
        console.log('\n7. Testing moderation rules...');
        const moderationRules = await service.getAllModerationRules();
        console.log(`Found ${moderationRules.length} moderation rules`);
        // Test content moderation
        console.log('\n8. Testing content moderation...');
        const testContent = '請聯繫我的電話 12345678 或 email test@example.com';
        const moderationResult = await service.moderateContent(testContent);
        console.log('Moderation result:', {
            isBlocked: moderationResult.isBlocked,
            flagged: moderationResult.flagged,
            violations: moderationResult.violations.length,
            modifiedContent: moderationResult.modifiedContent
        });
        // Test creating moderation rule
        console.log('\n9. Testing create moderation rule...');
        await service.createModerationRule({
            type: 'sensitive_word',
            pattern: '測試敏感詞',
            action: 'flag',
            isActive: true,
            severity: 'medium'
        });
        // Test multilingual content
        console.log('\n10. Testing multilingual content...');
        const contentKeys = await service.getAllContentKeys();
        console.log(`Found ${contentKeys.length} content keys`);
        // Test getting multilingual content
        const navHomeContent = await service.getMultilingualContent('nav.home');
        console.log(`Nav home translations: ${navHomeContent.length}`);
        // Test creating multilingual content
        console.log('\n11. Testing create multilingual content...');
        await service.createMultilingualContent({
            contentKey: 'test.message',
            language: 'zh-TW',
            content: '測試訊息',
            contentType: 'text',
            category: 'test',
            isActive: true
        });
        await service.createMultilingualContent({
            contentKey: 'test.message',
            language: 'en',
            content: 'Test Message',
            contentType: 'text',
            category: 'test',
            isActive: true
        });
        // Test getting public settings
        console.log('\n12. Testing public settings...');
        const publicSettings = await service.getPublicSettings();
        console.log('Public settings keys:', Object.keys(publicSettings));
        console.log('\n✅ All system settings tests passed!');
    }
    catch (error) {
        console.error('❌ Test failed:', error);
        throw error;
    }
}
// Run tests if this file is executed directly
if (require.main === module) {
    testSystemSettings()
        .then(() => {
        console.log('🎉 System settings tests completed successfully');
        process.exit(0);
    })
        .catch((error) => {
        console.error('💥 System settings tests failed:', error);
        process.exit(1);
    });
}
//# sourceMappingURL=test-system-settings.js.map