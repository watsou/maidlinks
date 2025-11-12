"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const SystemSettingsService_1 = require("../services/SystemSettingsService");
const auth_1 = require("../middleware/auth");
const simpleLogger_1 = require("../utils/simpleLogger");
const router = express_1.default.Router();
const systemSettingsService = new SystemSettingsService_1.SystemSettingsService();
// Middleware to check admin permissions
const requireAdmin = (req, res, next) => {
    if (!req.user || req.user.userType !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    next();
};
// Public endpoints (no authentication required)
// Get public settings for frontend
router.get('/public', async (req, res) => {
    try {
        const settings = await systemSettingsService.getPublicSettings();
        res.json({ success: true, data: settings });
    }
    catch (error) {
        simpleLogger_1.logger.error('Error fetching public settings:', error);
        res.status(500).json({ error: 'Failed to fetch public settings' });
    }
});
// Get multilingual content for frontend
router.get('/content/:contentKey', async (req, res) => {
    try {
        const { contentKey } = req.params;
        const { language } = req.query;
        const content = await systemSettingsService.getMultilingualContent(contentKey, language);
        res.json({ success: true, data: content });
    }
    catch (error) {
        simpleLogger_1.logger.error('Error fetching multilingual content:', error);
        res.status(500).json({ error: 'Failed to fetch content' });
    }
});
// Admin endpoints (authentication and admin role required)
// System Settings Management
router.get('/settings', auth_1.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { category } = req.query;
        let settings;
        if (category) {
            settings = await systemSettingsService.getSettingsByCategory(category);
        }
        else {
            settings = await systemSettingsService.getAllSettings();
        }
        res.json({ success: true, data: settings });
    }
    catch (error) {
        simpleLogger_1.logger.error('Error fetching settings:', error);
        res.status(500).json({ error: 'Failed to fetch settings' });
    }
});
router.get('/settings/:key', auth_1.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { key } = req.params;
        const setting = await systemSettingsService.getSetting(key);
        if (setting === null) {
            return res.status(404).json({ error: 'Setting not found' });
        }
        res.json({ success: true, data: setting });
    }
    catch (error) {
        simpleLogger_1.logger.error('Error fetching setting:', error);
        res.status(500).json({ error: 'Failed to fetch setting' });
    }
});
router.put('/settings/:key', auth_1.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { key } = req.params;
        const { value } = req.body;
        const updatedBy = req.user.id;
        if (value === undefined) {
            return res.status(400).json({ error: 'Value is required' });
        }
        const updatedSetting = await systemSettingsService.updateSetting(key, value, updatedBy);
        res.json({ success: true, data: updatedSetting });
    }
    catch (error) {
        simpleLogger_1.logger.error('Error updating setting:', error);
        res.status(500).json({ error: 'Failed to update setting' });
    }
});
router.post('/settings', auth_1.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { key, value, category, description, dataType, isPublic } = req.body;
        if (!key || !value || !category || !dataType) {
            return res.status(400).json({
                error: 'Key, value, category, and dataType are required'
            });
        }
        const newSetting = await systemSettingsService.createSetting({
            key,
            value,
            category,
            description,
            dataType,
            isPublic: isPublic || false
        });
        res.status(201).json({ success: true, data: newSetting });
    }
    catch (error) {
        simpleLogger_1.logger.error('Error creating setting:', error);
        res.status(500).json({ error: 'Failed to create setting' });
    }
});
// Moderation Rules Management
router.get('/moderation-rules', auth_1.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { type } = req.query;
        let rules;
        if (type) {
            rules = await systemSettingsService.getAllModerationRules();
            rules = rules.filter(rule => rule.type === type);
        }
        else {
            rules = await systemSettingsService.getAllModerationRules();
        }
        res.json({ success: true, data: rules });
    }
    catch (error) {
        simpleLogger_1.logger.error('Error fetching moderation rules:', error);
        res.status(500).json({ error: 'Failed to fetch moderation rules' });
    }
});
router.post('/moderation-rules', auth_1.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { type, pattern, action, replacement, severity } = req.body;
        if (!type || !pattern || !action || !severity) {
            return res.status(400).json({
                error: 'Type, pattern, action, and severity are required'
            });
        }
        const newRule = await systemSettingsService.createModerationRule({
            type,
            pattern,
            action,
            replacement,
            isActive: true,
            severity
        });
        res.status(201).json({ success: true, data: newRule });
    }
    catch (error) {
        simpleLogger_1.logger.error('Error creating moderation rule:', error);
        res.status(500).json({ error: 'Failed to create moderation rule' });
    }
});
router.put('/moderation-rules/:id', auth_1.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;
        const updatedRule = await systemSettingsService.updateModerationRule(id, updates);
        res.json({ success: true, data: updatedRule });
    }
    catch (error) {
        simpleLogger_1.logger.error('Error updating moderation rule:', error);
        res.status(500).json({ error: 'Failed to update moderation rule' });
    }
});
router.delete('/moderation-rules/:id', auth_1.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        await systemSettingsService.deleteModerationRule(id);
        res.json({ success: true, message: 'Moderation rule deleted successfully' });
    }
    catch (error) {
        simpleLogger_1.logger.error('Error deleting moderation rule:', error);
        res.status(500).json({ error: 'Failed to delete moderation rule' });
    }
});
// Content Moderation Testing
router.post('/moderate-content', auth_1.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { content } = req.body;
        if (!content) {
            return res.status(400).json({ error: 'Content is required' });
        }
        const result = await systemSettingsService.moderateContent(content);
        res.json({ success: true, data: result });
    }
    catch (error) {
        simpleLogger_1.logger.error('Error moderating content:', error);
        res.status(500).json({ error: 'Failed to moderate content' });
    }
});
// Multilingual Content Management
router.get('/multilingual-content', auth_1.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const contentKeys = await systemSettingsService.getAllContentKeys();
        res.json({ success: true, data: contentKeys });
    }
    catch (error) {
        simpleLogger_1.logger.error('Error fetching content keys:', error);
        res.status(500).json({ error: 'Failed to fetch content keys' });
    }
});
router.get('/multilingual-content/:contentKey', auth_1.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { contentKey } = req.params;
        const { language } = req.query;
        const content = await systemSettingsService.getMultilingualContent(contentKey, language);
        res.json({ success: true, data: content });
    }
    catch (error) {
        simpleLogger_1.logger.error('Error fetching multilingual content:', error);
        res.status(500).json({ error: 'Failed to fetch multilingual content' });
    }
});
router.post('/multilingual-content', auth_1.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { contentKey, language, content, contentType, category } = req.body;
        if (!contentKey || !language || !content || !contentType || !category) {
            return res.status(400).json({
                error: 'ContentKey, language, content, contentType, and category are required'
            });
        }
        const newContent = await systemSettingsService.createMultilingualContent({
            contentKey,
            language,
            content,
            contentType,
            category,
            isActive: true
        });
        res.status(201).json({ success: true, data: newContent });
    }
    catch (error) {
        simpleLogger_1.logger.error('Error creating multilingual content:', error);
        res.status(500).json({ error: 'Failed to create multilingual content' });
    }
});
router.put('/multilingual-content/:id', auth_1.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;
        const updatedContent = await systemSettingsService.updateMultilingualContent(id, updates);
        res.json({ success: true, data: updatedContent });
    }
    catch (error) {
        simpleLogger_1.logger.error('Error updating multilingual content:', error);
        res.status(500).json({ error: 'Failed to update multilingual content' });
    }
});
// Bulk operations
router.post('/multilingual-content/bulk', auth_1.authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { contents } = req.body;
        if (!Array.isArray(contents)) {
            return res.status(400).json({ error: 'Contents must be an array' });
        }
        const results = [];
        for (const content of contents) {
            try {
                const newContent = await systemSettingsService.createMultilingualContent(content);
                results.push({ success: true, data: newContent });
            }
            catch (error) {
                results.push({ success: false, error: error.message, content });
            }
        }
        res.json({ success: true, data: results });
    }
    catch (error) {
        simpleLogger_1.logger.error('Error bulk creating multilingual content:', error);
        res.status(500).json({ error: 'Failed to bulk create multilingual content' });
    }
});
exports.default = router;
//# sourceMappingURL=systemSettings.js.map