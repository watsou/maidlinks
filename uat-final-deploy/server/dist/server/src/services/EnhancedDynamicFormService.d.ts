import { DynamicForm, DynamicFormField, ConditionalLogic } from '../models/DynamicForm';
export interface FormTemplate {
    id: string;
    templateName: string;
    templateDescription?: string;
    category: string;
    templateData: any;
    previewImageUrl?: string;
    isPublic: boolean;
    usageCount: number;
    createdBy?: string;
    createdAt: Date;
    updatedAt: Date;
}
export interface FormBuilder {
    formId: string;
    fields: DynamicFormField[];
    layout: any;
    conditionalLogic: ConditionalLogic[];
}
export interface FormAnalytics {
    formId: string;
    totalViews: number;
    totalStarts: number;
    totalCompletions: number;
    conversionRate: number;
    averageCompletionTime: number;
    bounceRate: number;
    fieldAnalytics: Array<{
        fieldId: string;
        fieldName: string;
        skipRate: number;
        averageTime: number;
        errorRate: number;
    }>;
}
export declare class EnhancedDynamicFormService {
    /**
     * 獲取表單模板
     */
    getFormTemplates(category?: string, isPublic?: boolean): Promise<FormTemplate[]>;
    /**
     * 從模板創建表單
     */
    createFormFromTemplate(templateId: string, formName: string, createdBy?: string): Promise<DynamicForm>;
    /**
     * 表單拖拽編輯器 - 更新欄位順序
     */
    updateFieldOrder(formId: string, fieldOrders: Array<{
        fieldId: string;
        displayOrder: number;
    }>): Promise<boolean>;
    /**
     * 添加條件邏輯到欄位
     */
    addConditionalLogic(fieldId: string, conditionalLogic: ConditionalLogic[]): Promise<DynamicFormField | null>;
    /**
     * 驗證表單數據並應用條件邏輯
     */
    validateFormWithConditionalLogic(formId: string, formData: Record<string, any>): Promise<{
        isValid: boolean;
        errors: Array<{
            fieldId: string;
            message: string;
        }>;
        conditionalActions: Array<{
            fieldId: string;
            action: string;
            shouldApply: boolean;
        }>;
    }>;
    /**
     * 獲取表單分析數據
     */
    getFormAnalytics(formId: string, dateRange?: {
        start: Date;
        end: Date;
    }): Promise<FormAnalytics>;
    /**
     * 創建表單版本
     */
    createFormVersion(formId: string, versionNotes?: string, createdBy?: string): Promise<DynamicForm>;
    /**
     * 獲取表單版本歷史
     */
    getFormVersionHistory(formId: string): Promise<DynamicForm[]>;
    /**
     * 發布表單版本
     */
    publishFormVersion(formId: string): Promise<DynamicForm | null>;
    /**
     * 獲取表單統計
     */
    getFormStatistics(formId: string): Promise<any>;
    /**
     * 私有方法：獲取模板
     */
    private getTemplateById;
    /**
     * 私有方法：驗證欄位值
     */
    private validateFieldValue;
    /**
     * 私有方法：映射模板數據
     */
    private mapRowToTemplate;
}
export declare const enhancedDynamicFormService: EnhancedDynamicFormService;
//# sourceMappingURL=EnhancedDynamicFormService.d.ts.map