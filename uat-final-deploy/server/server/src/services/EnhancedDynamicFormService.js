"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.enhancedDynamicFormService = exports.EnhancedDynamicFormService = void 0;
const DynamicForm_1 = __importDefault(require("../models/DynamicForm"));
const database_1 = require("../config/database");
class EnhancedDynamicFormService {
    /**
     * 獲取表單模板
     */
    async getFormTemplates(category, isPublic) {
        let query = 'SELECT * FROM form_templates WHERE 1=1';
        const values = [];
        let paramCount = 0;
        if (category) {
            paramCount++;
            query += ` AND category = $${paramCount}`;
            values.push(category);
        }
        if (isPublic !== undefined) {
            paramCount++;
            query += ` AND is_public = $${paramCount}`;
            values.push(isPublic);
        }
        query += ' ORDER BY usage_count DESC, created_at DESC';
        const result = await database_1.pool.query(query, values);
        return result.rows.map(row => this.mapRowToTemplate(row));
    }
    /**
     * 從模板創建表單
     */
    async createFormFromTemplate(templateId, formName, createdBy) {
        const template = await this.getTemplateById(templateId);
        if (!template) {
            throw new Error('模板不存在');
        }
        const client = await database_1.pool.connect();
        try {
            await client.query('BEGIN');
            // 創建表單
            const form = await DynamicForm_1.default.createForm({
                formName,
                formType: 'custom',
                targetUserType: 'both',
                createdBy
            });
            // 從模板數據創建欄位
            const templateData = template.templateData;
            if (templateData.fields && Array.isArray(templateData.fields)) {
                for (let i = 0; i < templateData.fields.length; i++) {
                    const fieldData = templateData.fields[i];
                    await DynamicForm_1.default.createField({
                        formId: form.id,
                        fieldName: fieldData.fieldName,
                        fieldType: fieldData.fieldType,
                        fieldLabel: fieldData.fieldLabel,
                        fieldOptions: fieldData.fieldOptions,
                        validationRules: fieldData.validationRules || {},
                        isRequired: fieldData.isRequired || false,
                        displayOrder: fieldData.displayOrder || i + 1
                    });
                }
            }
            // 更新模板使用次數
            await client.query('UPDATE form_templates SET usage_count = usage_count + 1 WHERE id = $1', [templateId]);
            await client.query('COMMIT');
            return await DynamicForm_1.default.getFormById(form.id);
        }
        catch (error) {
            await client.query('ROLLBACK');
            throw error;
        }
        finally {
            client.release();
        }
    }
    /**
     * 表單拖拽編輯器 - 更新欄位順序
     */
    async updateFieldOrder(formId, fieldOrders) {
        return await DynamicForm_1.default.updateFieldsOrder(fieldOrders);
    }
    /**
     * 添加條件邏輯到欄位
     */
    async addConditionalLogic(fieldId, conditionalLogic) {
        const field = await DynamicForm_1.default.getFieldById(fieldId);
        if (!field) {
            throw new Error('欄位不存在');
        }
        const existingLogic = field.conditionalLogic || [];
        const updatedLogic = [...existingLogic, ...conditionalLogic];
        return await DynamicForm_1.default.updateField(fieldId, {
            conditionalLogic: updatedLogic
        });
    }
    /**
     * 驗證表單數據並應用條件邏輯
     */
    async validateFormWithConditionalLogic(formId, formData) {
        const form = await DynamicForm_1.default.getFormById(formId);
        if (!form || !form.fields) {
            throw new Error('表單不存在');
        }
        const errors = [];
        const conditionalActions = [];
        // 收集所有條件邏輯
        const allConditionalLogic = [];
        form.fields.forEach(field => {
            if (field.conditionalLogic && field.conditionalLogic.length > 0) {
                allConditionalLogic.push(...field.conditionalLogic);
            }
        });
        // 驗證條件邏輯
        if (allConditionalLogic.length > 0) {
            const logicResults = DynamicForm_1.default.validateConditionalLogic(allConditionalLogic, formData);
            conditionalActions.push(...logicResults);
        }
        // 基本欄位驗證
        for (const field of form.fields) {
            const value = formData[field.fieldName];
            // 檢查是否因條件邏輯而隱藏
            const isHidden = conditionalActions.some(action => action.fieldId === field.id && action.action === 'hide' && action.shouldApply);
            if (isHidden) {
                continue; // 跳過隱藏的欄位
            }
            // 檢查必填欄位
            if (field.isRequired && (!value || value === '')) {
                errors.push({
                    fieldId: field.id,
                    message: `${Object.values(field.fieldLabel)[0]} 為必填欄位`
                });
            }
            // 應用驗證規則
            if (value && field.validationRules) {
                const validationErrors = this.validateFieldValue(field, value);
                errors.push(...validationErrors.map(error => ({
                    fieldId: field.id,
                    message: error
                })));
            }
        }
        return {
            isValid: errors.length === 0,
            errors,
            conditionalActions
        };
    }
    /**
     * 獲取表單分析數據
     */
    async getFormAnalytics(formId, dateRange) {
        let query = `
      SELECT 
        form_id,
        SUM(total_views) as total_views,
        SUM(total_starts) as total_starts,
        SUM(total_completions) as total_completions,
        AVG(average_completion_time) as avg_completion_time,
        AVG(bounce_rate) as avg_bounce_rate
      FROM form_analytics 
      WHERE form_id = $1
    `;
        const values = [formId];
        let paramCount = 1;
        if (dateRange) {
            paramCount++;
            query += ` AND analytics_date >= $${paramCount}`;
            values.push(dateRange.start);
            paramCount++;
            query += ` AND analytics_date <= $${paramCount}`;
            values.push(dateRange.end);
        }
        query += ' GROUP BY form_id';
        const result = await database_1.pool.query(query, values);
        const analytics = result.rows[0];
        if (!analytics) {
            return {
                formId,
                totalViews: 0,
                totalStarts: 0,
                totalCompletions: 0,
                conversionRate: 0,
                averageCompletionTime: 0,
                bounceRate: 0,
                fieldAnalytics: []
            };
        }
        const conversionRate = analytics.total_starts > 0
            ? (analytics.total_completions / analytics.total_starts) * 100
            : 0;
        return {
            formId,
            totalViews: parseInt(analytics.total_views) || 0,
            totalStarts: parseInt(analytics.total_starts) || 0,
            totalCompletions: parseInt(analytics.total_completions) || 0,
            conversionRate,
            averageCompletionTime: parseFloat(analytics.avg_completion_time) || 0,
            bounceRate: parseFloat(analytics.avg_bounce_rate) || 0,
            fieldAnalytics: [] // 需要額外查詢
        };
    }
    /**
     * 創建表單版本
     */
    async createFormVersion(formId, versionNotes, createdBy) {
        return await DynamicForm_1.default.duplicateForm(formId, versionNotes, createdBy);
    }
    /**
     * 獲取表單版本歷史
     */
    async getFormVersionHistory(formId) {
        return await DynamicForm_1.default.getFormVersions(formId);
    }
    /**
     * 發布表單版本
     */
    async publishFormVersion(formId) {
        return await DynamicForm_1.default.publishForm(formId);
    }
    /**
     * 獲取表單統計
     */
    async getFormStatistics(formId) {
        return await DynamicForm_1.default.getFormStatistics(formId);
    }
    /**
     * 私有方法：獲取模板
     */
    async getTemplateById(templateId) {
        const query = 'SELECT * FROM form_templates WHERE id = $1';
        const result = await database_1.pool.query(query, [templateId]);
        if (result.rows.length === 0) {
            return null;
        }
        return this.mapRowToTemplate(result.rows[0]);
    }
    /**
     * 私有方法：驗證欄位值
     */
    validateFieldValue(field, value) {
        const errors = [];
        const rules = field.validationRules;
        if (!rules)
            return errors;
        // 長度驗證
        if (rules.minLength && value.length < rules.minLength) {
            errors.push(`最少需要 ${rules.minLength} 個字符`);
        }
        if (rules.maxLength && value.length > rules.maxLength) {
            errors.push(`最多只能 ${rules.maxLength} 個字符`);
        }
        // 數值驗證
        if (field.fieldType === 'number') {
            const numValue = Number(value);
            if (rules.min && numValue < rules.min) {
                errors.push(`數值不能小於 ${rules.min}`);
            }
            if (rules.max && numValue > rules.max) {
                errors.push(`數值不能大於 ${rules.max}`);
            }
        }
        // 正則表達式驗證
        if (rules.pattern) {
            const regex = new RegExp(rules.pattern);
            if (!regex.test(value)) {
                errors.push(rules.patternMessage || '格式不正確');
            }
        }
        // 電子郵件驗證
        if (field.fieldType === 'email') {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(value)) {
                errors.push('請輸入有效的電子郵件地址');
            }
        }
        // 電話號碼驗證
        if (field.fieldType === 'phone') {
            const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
            if (!phoneRegex.test(value.replace(/[\s\-\(\)]/g, ''))) {
                errors.push('請輸入有效的電話號碼');
            }
        }
        // URL 驗證
        if (field.fieldType === 'url') {
            try {
                new URL(value);
            }
            catch {
                errors.push('請輸入有效的網址');
            }
        }
        return errors;
    }
    /**
     * 私有方法：映射模板數據
     */
    mapRowToTemplate(row) {
        return {
            id: row.id,
            templateName: row.template_name,
            templateDescription: row.template_description,
            category: row.category,
            templateData: typeof row.template_data === 'string'
                ? JSON.parse(row.template_data)
                : row.template_data,
            previewImageUrl: row.preview_image_url,
            isPublic: row.is_public,
            usageCount: row.usage_count,
            createdBy: row.created_by,
            createdAt: new Date(row.created_at),
            updatedAt: new Date(row.updated_at)
        };
    }
}
exports.EnhancedDynamicFormService = EnhancedDynamicFormService;
exports.enhancedDynamicFormService = new EnhancedDynamicFormService();
//# sourceMappingURL=EnhancedDynamicFormService.js.map