export interface DynamicForm {
    id: string;
    formName: string;
    formType: 'helper_profile' | 'employer_preferences' | 'custom';
    targetUserType: 'employer' | 'helper' | 'both';
    isActive: boolean;
    version: number;
    parentFormId?: string;
    versionNotes?: string;
    publishedAt?: Date;
    createdBy?: string;
    createdAt: Date;
    updatedAt: Date;
    fields?: DynamicFormField[];
    layout?: FormLayout;
}
export interface FormLayout {
    theme: 'default' | 'modern' | 'minimal' | 'colorful';
    columns: number;
    spacing: 'compact' | 'normal' | 'relaxed';
    showProgressBar: boolean;
    allowSaveProgress: boolean;
    submitButtonText?: Record<string, string>;
    customCSS?: string;
}
export interface DynamicFormField {
    id: string;
    formId: string;
    fieldName: string;
    fieldType: 'text' | 'number' | 'select' | 'multiselect' | 'checkbox' | 'radio' | 'textarea' | 'date' | 'file' | 'rating' | 'slider' | 'color' | 'url' | 'email' | 'phone';
    fieldLabel: Record<string, string>;
    fieldOptions?: Record<string, any>;
    validationRules: Record<string, any>;
    conditionalLogic?: ConditionalLogic[];
    dependencies?: string[];
    isRequired: boolean;
    displayOrder: number;
    isActive: boolean;
    width?: 'full' | 'half' | 'third' | 'quarter';
    placeholder?: Record<string, string>;
    helpText?: Record<string, string>;
    createdAt: Date;
    updatedAt: Date;
}
export interface ConditionalLogic {
    id: string;
    condition: 'equals' | 'not_equals' | 'contains' | 'not_contains' | 'greater_than' | 'less_than' | 'is_empty' | 'is_not_empty';
    targetFieldId: string;
    targetValue: any;
    action: 'show' | 'hide' | 'require' | 'optional' | 'enable' | 'disable';
}
export interface DynamicFormResponse {
    id: string;
    formId: string;
    userId: string;
    fieldId: string;
    responseValue: any;
    submittedAt: Date;
}
export declare class DynamicFormModel {
    /**
     * 創建動態表單
     */
    static createForm(formData: {
        formName: string;
        formType: 'helper_profile' | 'employer_preferences' | 'custom';
        targetUserType: 'employer' | 'helper' | 'both';
        createdBy?: string;
    }): Promise<DynamicForm>;
    /**
     * 獲取所有活躍表單
     */
    static getActiveForms(targetUserType?: string): Promise<DynamicForm[]>;
    /**
     * 根據 ID 獲取表單
     */
    static getFormById(formId: string): Promise<DynamicForm | null>;
    /**
     * 創建表單欄位
     */
    static createField(fieldData: {
        formId: string;
        fieldName: string;
        fieldType: DynamicFormField['fieldType'];
        fieldLabel: Record<string, string>;
        fieldOptions?: Record<string, any>;
        validationRules?: Record<string, any>;
        isRequired?: boolean;
        displayOrder?: number;
    }): Promise<DynamicFormField>;
    /**
     * 更新表單欄位
     */
    static updateField(fieldId: string, updates: Partial<DynamicFormField>): Promise<DynamicFormField | null>;
    /**
     * 根據 ID 獲取欄位
     */
    static getFieldById(fieldId: string): Promise<DynamicFormField | null>;
    /**
     * 提交表單回答
     */
    static submitResponse(responseData: {
        formId: string;
        userId: string;
        fieldId: string;
        responseValue: any;
    }): Promise<DynamicFormResponse>;
    /**
     * 獲取用戶的表單回答
     */
    static getUserResponses(formId: string, userId: string): Promise<DynamicFormResponse[]>;
    /**
     * 獲取用戶所有表單的回答（格式化為物件）
     */
    static getUserFormData(userId: string, formType?: string): Promise<Record<string, any>>;
    /**
     * 刪除表單欄位
     */
    static deleteField(fieldId: string): Promise<boolean>;
    /**
     * 批量更新欄位順序（拖拽功能）
     */
    static updateFieldsOrder(fieldOrders: Array<{
        fieldId: string;
        displayOrder: number;
    }>): Promise<boolean>;
    /**
     * 複製表單（用於版本控制）
     */
    static duplicateForm(formId: string, versionNotes?: string, createdBy?: string): Promise<DynamicForm>;
    /**
     * 獲取表單版本歷史
     */
    static getFormVersions(formId: string): Promise<DynamicForm[]>;
    /**
     * 發布表單版本
     */
    static publishForm(formId: string): Promise<DynamicForm | null>;
    /**
     * 驗證條件邏輯
     */
    static validateConditionalLogic(conditionalLogic: ConditionalLogic[], formData: Record<string, any>): {
        fieldId: string;
        action: string;
        shouldApply: boolean;
    }[];
    /**
     * 獲取表單統計資訊
     */
    static getFormStatistics(formId: string): Promise<{
        totalResponses: number;
        completionRate: number;
        averageCompletionTime: number;
        fieldStatistics: Array<{
            fieldId: string;
            fieldName: string;
            responseCount: number;
            responseRate: number;
            commonValues?: any[];
        }>;
    }>;
    /**
     * 映射資料庫行到 DynamicForm 物件
     */
    private static mapRowToForm;
    /**
     * 映射資料庫行到 DynamicFormField 物件
     */
    private static mapRowToField;
    /**
     * 映射資料庫行到 DynamicFormResponse 物件
     */
    private static mapRowToResponse;
}
export default DynamicFormModel;
//# sourceMappingURL=DynamicForm.d.ts.map