import { db } from '../config/database';
import { QueryResult } from 'pg';
import { ValidationError } from '../utils/validation';

export interface DynamicForm {
  id: string;
  formName: string;
  formType: 'helper_profile' | 'employer_preferences' | 'custom';
  targetUserType: 'employer' | 'helper' | 'both';
  isActive: boolean;
  version: number;
  parentFormId?: string; // 用於版本控制
  versionNotes?: string; // 版本說明
  publishedAt?: Date; // 發布時間
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
  fields?: DynamicFormField[];
  layout?: FormLayout; // 表單佈局配置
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
  fieldLabel: Record<string, string>; // 多語言標籤
  fieldOptions?: Record<string, any>; // 選項值
  validationRules: Record<string, any>;
  conditionalLogic?: ConditionalLogic[]; // 條件邏輯
  dependencies?: string[]; // 依賴的欄位 ID
  isRequired: boolean;
  displayOrder: number;
  isActive: boolean;
  width?: 'full' | 'half' | 'third' | 'quarter'; // 欄位寬度
  placeholder?: Record<string, string>; // 多語言佔位符
  helpText?: Record<string, string>; // 多語言幫助文字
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

export class DynamicFormModel {
  /**
   * 創建動態表單
   */
  static async createForm(formData: {
    formName: string;
    formType: 'helper_profile' | 'employer_preferences' | 'custom';
    targetUserType: 'employer' | 'helper' | 'both';
    createdBy?: string;
  }): Promise<DynamicForm> {
    if (!formData.formName) {
      throw new ValidationError('驗證失敗', [
        { field: 'formName', message: '表單名稱不能為空' }
      ]);
    }

    const query = `
      INSERT INTO dynamic_forms (form_name, form_type, target_user_type, created_by)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    
    const values = [
      formData.formName,
      formData.formType,
      formData.targetUserType,
      formData.createdBy || null
    ];

    const result: QueryResult = await db.query(query, values);
    return this.mapRowToForm(result.rows[0]);
  }

  /**
   * 獲取所有活躍表單
   */
  static async getActiveForms(targetUserType?: string): Promise<DynamicForm[]> {
    let query = `
      SELECT df.*, 
             COALESCE(
               json_agg(
                 json_build_object(
                   'id', dff.id,
                   'fieldName', dff.field_name,
                   'fieldType', dff.field_type,
                   'fieldLabel', dff.field_label,
                   'fieldOptions', dff.field_options,
                   'validationRules', dff.validation_rules,
                   'isRequired', dff.is_required,
                   'displayOrder', dff.display_order,
                   'isActive', dff.is_active
                 )
                 ORDER BY dff.display_order ASC
               ) FILTER (WHERE dff.id IS NOT NULL),
               '[]'
             ) as fields
      FROM dynamic_forms df
      LEFT JOIN dynamic_form_fields dff ON df.id = dff.form_id AND dff.is_active = true
      WHERE df.is_active = true
    `;
    
    const values: any[] = [];
    
    if (targetUserType) {
      query += ` AND (df.target_user_type = $1 OR df.target_user_type = 'both')`;
      values.push(targetUserType);
    }
    
    query += ` GROUP BY df.id ORDER BY df.created_at DESC`;
    
    const result: QueryResult = await db.query(query, values);
    return result.rows.map(row => this.mapRowToForm(row));
  }

  /**
   * 根據 ID 獲取表單
   */
  static async getFormById(formId: string): Promise<DynamicForm | null> {
    const query = `
      SELECT df.*, 
             COALESCE(
               json_agg(
                 json_build_object(
                   'id', dff.id,
                   'fieldName', dff.field_name,
                   'fieldType', dff.field_type,
                   'fieldLabel', dff.field_label,
                   'fieldOptions', dff.field_options,
                   'validationRules', dff.validation_rules,
                   'isRequired', dff.is_required,
                   'displayOrder', dff.display_order,
                   'isActive', dff.is_active
                 )
                 ORDER BY dff.display_order ASC
               ) FILTER (WHERE dff.id IS NOT NULL),
               '[]'
             ) as fields
      FROM dynamic_forms df
      LEFT JOIN dynamic_form_fields dff ON df.id = dff.form_id
      WHERE df.id = $1
      GROUP BY df.id
    `;
    
    const result: QueryResult = await db.query(query, [formId]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return this.mapRowToForm(result.rows[0]);
  }

  /**
   * 創建表單欄位
   */
  static async createField(fieldData: {
    formId: string;
    fieldName: string;
    fieldType: DynamicFormField['fieldType'];
    fieldLabel: Record<string, string>;
    fieldOptions?: Record<string, any>;
    validationRules?: Record<string, any>;
    isRequired?: boolean;
    displayOrder?: number;
  }): Promise<DynamicFormField> {
    if (!fieldData.formId || !fieldData.fieldName) {
      throw new ValidationError('驗證失敗', [
        { field: 'formId', message: '表單 ID 不能為空' },
        { field: 'fieldName', message: '欄位名稱不能為空' }
      ]);
    }

    const query = `
      INSERT INTO dynamic_form_fields (
        form_id, field_name, field_type, field_label, field_options,
        validation_rules, is_required, display_order
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;
    
    const values = [
      fieldData.formId,
      fieldData.fieldName,
      fieldData.fieldType,
      JSON.stringify(fieldData.fieldLabel),
      JSON.stringify(fieldData.fieldOptions || {}),
      JSON.stringify(fieldData.validationRules || {}),
      fieldData.isRequired || false,
      fieldData.displayOrder || 0
    ];

    const result: QueryResult = await db.query(query, values);
    return this.mapRowToField(result.rows[0]);
  }

  /**
   * 更新表單欄位
   */
  static async updateField(fieldId: string, updates: Partial<DynamicFormField>): Promise<DynamicFormField | null> {
    const setClause = [];
    const values = [];
    let paramIndex = 1;

    if (updates.fieldLabel !== undefined) {
      setClause.push(`field_label = $${paramIndex++}`);
      values.push(JSON.stringify(updates.fieldLabel));
    }

    if (updates.fieldOptions !== undefined) {
      setClause.push(`field_options = $${paramIndex++}`);
      values.push(JSON.stringify(updates.fieldOptions));
    }

    if (updates.validationRules !== undefined) {
      setClause.push(`validation_rules = $${paramIndex++}`);
      values.push(JSON.stringify(updates.validationRules));
    }

    if (updates.isRequired !== undefined) {
      setClause.push(`is_required = $${paramIndex++}`);
      values.push(updates.isRequired);
    }

    if (updates.displayOrder !== undefined) {
      setClause.push(`display_order = $${paramIndex++}`);
      values.push(updates.displayOrder);
    }

    if (updates.isActive !== undefined) {
      setClause.push(`is_active = $${paramIndex++}`);
      values.push(updates.isActive);
    }

    if (setClause.length === 0) {
      return this.getFieldById(fieldId);
    }

    values.push(fieldId);
    
    const query = `
      UPDATE dynamic_form_fields
      SET ${setClause.join(', ')}, updated_at = NOW()
      WHERE id = $${paramIndex}
      RETURNING *
    `;
    
    const result: QueryResult = await db.query(query, values);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return this.mapRowToField(result.rows[0]);
  }

  /**
   * 根據 ID 獲取欄位
   */
  static async getFieldById(fieldId: string): Promise<DynamicFormField | null> {
    const query = `SELECT * FROM dynamic_form_fields WHERE id = $1`;
    const result: QueryResult = await db.query(query, [fieldId]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return this.mapRowToField(result.rows[0]);
  }

  /**
   * 提交表單回答
   */
  static async submitResponse(responseData: {
    formId: string;
    userId: string;
    fieldId: string;
    responseValue: any;
  }): Promise<DynamicFormResponse> {
    const query = `
      INSERT INTO dynamic_form_responses (form_id, user_id, field_id, response_value)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (form_id, user_id, field_id)
      DO UPDATE SET response_value = $4, submitted_at = NOW()
      RETURNING *
    `;
    
    const values = [
      responseData.formId,
      responseData.userId,
      responseData.fieldId,
      JSON.stringify(responseData.responseValue)
    ];

    const result: QueryResult = await db.query(query, values);
    return this.mapRowToResponse(result.rows[0]);
  }

  /**
   * 獲取用戶的表單回答
   */
  static async getUserResponses(formId: string, userId: string): Promise<DynamicFormResponse[]> {
    const query = `
      SELECT dfr.*, dff.field_name, dff.field_type
      FROM dynamic_form_responses dfr
      JOIN dynamic_form_fields dff ON dfr.field_id = dff.id
      WHERE dfr.form_id = $1 AND dfr.user_id = $2
      ORDER BY dff.display_order ASC
    `;
    
    const result: QueryResult = await db.query(query, [formId, userId]);
    return result.rows.map(row => this.mapRowToResponse(row));
  }

  /**
   * 獲取用戶所有表單的回答（格式化為物件）
   */
  static async getUserFormData(userId: string, formType?: string): Promise<Record<string, any>> {
    let query = `
      SELECT dfr.response_value, dff.field_name, df.form_type
      FROM dynamic_form_responses dfr
      JOIN dynamic_form_fields dff ON dfr.field_id = dff.id
      JOIN dynamic_forms df ON dfr.form_id = df.id
      WHERE dfr.user_id = $1 AND df.is_active = true AND dff.is_active = true
    `;
    
    const values: any[] = [userId];
    
    if (formType) {
      query += ` AND df.form_type = $2`;
      values.push(formType);
    }
    
    const result: QueryResult = await db.query(query, values);
    
    const formData: Record<string, any> = {};
    
    result.rows.forEach(row => {
      const value = typeof row.response_value === 'string' 
        ? JSON.parse(row.response_value) 
        : row.response_value;
      formData[row.field_name] = value;
    });
    
    return formData;
  }

  /**
   * 刪除表單欄位
   */
  static async deleteField(fieldId: string): Promise<boolean> {
    const query = `DELETE FROM dynamic_form_fields WHERE id = $1`;
    const result: QueryResult = await db.query(query, [fieldId]);
    return result.rowCount > 0;
  }

  /**
   * 批量更新欄位順序（拖拽功能）
   */
  static async updateFieldsOrder(fieldOrders: Array<{ fieldId: string; displayOrder: number }>): Promise<boolean> {
    const client = await db.connect();
    
    try {
      await client.query('BEGIN');
      
      for (const { fieldId, displayOrder } of fieldOrders) {
        await client.query(
          'UPDATE dynamic_form_fields SET display_order = $1, updated_at = NOW() WHERE id = $2',
          [displayOrder, fieldId]
        );
      }
      
      await client.query('COMMIT');
      return true;
    } catch (error: any) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * 複製表單（用於版本控制）
   */
  static async duplicateForm(formId: string, versionNotes?: string, createdBy?: string): Promise<DynamicForm> {
    const originalForm = await this.getFormById(formId);
    if (!originalForm) {
      throw new Error('原始表單不存在');
    }

    const client = await db.connect();
    
    try {
      await client.query('BEGIN');
      
      // 創建新版本表單
      const newFormQuery = `
        INSERT INTO dynamic_forms (
          form_name, form_type, target_user_type, parent_form_id, 
          version_notes, created_by, layout
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *
      `;
      
      const newFormValues = [
        `${originalForm.formName} (v${originalForm.version + 1})`,
        originalForm.formType,
        originalForm.targetUserType,
        originalForm.parentFormId || originalForm.id,
        versionNotes || `版本 ${originalForm.version + 1}`,
        createdBy,
        JSON.stringify(originalForm.layout || {})
      ];

      const newFormResult = await client.query(newFormQuery, newFormValues);
      const newForm = this.mapRowToForm(newFormResult.rows[0]);

      // 複製所有欄位
      if (originalForm.fields && originalForm.fields.length > 0) {
        for (const field of originalForm.fields) {
          const fieldQuery = `
            INSERT INTO dynamic_form_fields (
              form_id, field_name, field_type, field_label, field_options,
              validation_rules, conditional_logic, dependencies, is_required,
              display_order, width, placeholder, help_text
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
          `;
          
          const fieldValues = [
            newForm.id,
            field.fieldName,
            field.fieldType,
            JSON.stringify(field.fieldLabel),
            JSON.stringify(field.fieldOptions || {}),
            JSON.stringify(field.validationRules || {}),
            JSON.stringify(field.conditionalLogic || []),
            JSON.stringify(field.dependencies || []),
            field.isRequired,
            field.displayOrder,
            field.width || 'full',
            JSON.stringify(field.placeholder || {}),
            JSON.stringify(field.helpText || {})
          ];

          await client.query(fieldQuery, fieldValues);
        }
      }
      
      await client.query('COMMIT');
      return await this.getFormById(newForm.id) as DynamicForm;
    } catch (error: any) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * 獲取表單版本歷史
   */
  static async getFormVersions(formId: string): Promise<DynamicForm[]> {
    const query = `
      SELECT * FROM dynamic_forms 
      WHERE id = $1 OR parent_form_id = $1 
      ORDER BY version DESC, created_at DESC
    `;
    
    const result: QueryResult = await db.query(query, [formId]);
    return result.rows.map(row => this.mapRowToForm(row));
  }

  /**
   * 發布表單版本
   */
  static async publishForm(formId: string): Promise<DynamicForm | null> {
    const query = `
      UPDATE dynamic_forms 
      SET is_active = true, published_at = NOW(), updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `;
    
    const result: QueryResult = await db.query(query, [formId]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return this.mapRowToForm(result.rows[0]);
  }

  /**
   * 驗證條件邏輯
   */
  static validateConditionalLogic(
    conditionalLogic: ConditionalLogic[], 
    formData: Record<string, any>
  ): { fieldId: string; action: string; shouldApply: boolean }[] {
    const results: { fieldId: string; action: string; shouldApply: boolean }[] = [];
    
    for (const logic of conditionalLogic) {
      const targetValue = formData[logic.targetFieldId];
      let shouldApply = false;
      
      switch (logic.condition) {
        case 'equals':
          shouldApply = targetValue === logic.targetValue;
          break;
        case 'not_equals':
          shouldApply = targetValue !== logic.targetValue;
          break;
        case 'contains':
          shouldApply = Array.isArray(targetValue) 
            ? targetValue.includes(logic.targetValue)
            : String(targetValue).includes(String(logic.targetValue));
          break;
        case 'not_contains':
          shouldApply = Array.isArray(targetValue) 
            ? !targetValue.includes(logic.targetValue)
            : !String(targetValue).includes(String(logic.targetValue));
          break;
        case 'greater_than':
          shouldApply = Number(targetValue) > Number(logic.targetValue);
          break;
        case 'less_than':
          shouldApply = Number(targetValue) < Number(logic.targetValue);
          break;
        case 'is_empty':
          shouldApply = !targetValue || targetValue === '' || 
            (Array.isArray(targetValue) && targetValue.length === 0);
          break;
        case 'is_not_empty':
          shouldApply = !!targetValue && targetValue !== '' && 
            (!Array.isArray(targetValue) || targetValue.length > 0);
          break;
      }
      
      results.push({
        fieldId: logic.id,
        action: logic.action,
        shouldApply
      });
    }
    
    return results;
  }

  /**
   * 獲取表單統計資訊
   */
  static async getFormStatistics(formId: string): Promise<{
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
  }> {
    const statsQuery = `
      SELECT 
        COUNT(DISTINCT dfr.user_id) as total_responses,
        COUNT(dff.id) as total_fields,
        COUNT(dfr.id) as total_field_responses
      FROM dynamic_forms df
      LEFT JOIN dynamic_form_fields dff ON df.id = dff.form_id AND dff.is_active = true
      LEFT JOIN dynamic_form_responses dfr ON dff.id = dfr.field_id
      WHERE df.id = $1
      GROUP BY df.id
    `;
    
    const statsResult = await db.query(statsQuery, [formId]);
    const stats = statsResult.rows[0] || { total_responses: 0, total_fields: 0, total_field_responses: 0 };
    
    const fieldStatsQuery = `
      SELECT 
        dff.id as field_id,
        dff.field_name,
        COUNT(dfr.id) as response_count,
        CASE 
          WHEN $2 > 0 THEN (COUNT(dfr.id)::float / $2 * 100)
          ELSE 0 
        END as response_rate
      FROM dynamic_form_fields dff
      LEFT JOIN dynamic_form_responses dfr ON dff.id = dfr.field_id
      WHERE dff.form_id = $1 AND dff.is_active = true
      GROUP BY dff.id, dff.field_name
      ORDER BY dff.display_order
    `;
    
    const fieldStatsResult = await db.query(fieldStatsQuery, [formId, stats.total_responses]);
    
    return {
      totalResponses: parseInt(stats.total_responses),
      completionRate: stats.total_fields > 0 
        ? (stats.total_field_responses / (stats.total_responses * stats.total_fields)) * 100 
        : 0,
      averageCompletionTime: 0, // 需要額外的時間追蹤
      fieldStatistics: fieldStatsResult.rows.map(row => ({
        fieldId: row.field_id,
        fieldName: row.field_name,
        responseCount: parseInt(row.response_count),
        responseRate: parseFloat(row.response_rate)
      }))
    };
  }

  /**
   * 映射資料庫行到 DynamicForm 物件
   */
  private static mapRowToForm(row: any): DynamicForm {
    return {
      id: row.id,
      formName: row.form_name,
      formType: row.form_type,
      targetUserType: row.target_user_type,
      isActive: row.is_active,
      version: row.version,
      parentFormId: row.parent_form_id,
      versionNotes: row.version_notes,
      publishedAt: row.published_at ? new Date(row.published_at) : undefined,
      createdBy: row.created_by,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      fields: row.fields || [],
      layout: row.layout ? (typeof row.layout === 'string' ? JSON.parse(row.layout) : row.layout) : undefined
    };
  }

  /**
   * 映射資料庫行到 DynamicFormField 物件
   */
  private static mapRowToField(row: any): DynamicFormField {
    return {
      id: row.id,
      formId: row.form_id,
      fieldName: row.field_name,
      fieldType: row.field_type,
      fieldLabel: typeof row.field_label === 'string' ? JSON.parse(row.field_label) : row.field_label,
      fieldOptions: typeof row.field_options === 'string' ? JSON.parse(row.field_options) : row.field_options,
      validationRules: typeof row.validation_rules === 'string' ? JSON.parse(row.validation_rules) : row.validation_rules,
      conditionalLogic: row.conditional_logic ? 
        (typeof row.conditional_logic === 'string' ? JSON.parse(row.conditional_logic) : row.conditional_logic) : [],
      dependencies: row.dependencies ? 
        (typeof row.dependencies === 'string' ? JSON.parse(row.dependencies) : row.dependencies) : [],
      isRequired: row.is_required,
      displayOrder: row.display_order,
      isActive: row.is_active,
      width: row.width || 'full',
      placeholder: row.placeholder ? 
        (typeof row.placeholder === 'string' ? JSON.parse(row.placeholder) : row.placeholder) : {},
      helpText: row.help_text ? 
        (typeof row.help_text === 'string' ? JSON.parse(row.help_text) : row.help_text) : {},
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at)
    };
  }

  /**
   * 映射資料庫行到 DynamicFormResponse 物件
   */
  private static mapRowToResponse(row: any): DynamicFormResponse {
    return {
      id: row.id,
      formId: row.form_id,
      userId: row.user_id,
      fieldId: row.field_id,
      responseValue: typeof row.response_value === 'string' ? JSON.parse(row.response_value) : row.response_value,
      submittedAt: new Date(row.submitted_at)
    };
  }
}

export default DynamicFormModel;