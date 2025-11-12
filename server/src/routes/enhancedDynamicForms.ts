import express, { Request, Response } from 'express';
import { enhancedDynamicFormService } from '../services/EnhancedDynamicFormService';
import DynamicFormModel from '../models/DynamicForm';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();

// 獲取表單模板
router.get('/templates', async (req: Request, res: Response) => {
  try {
    const { category, isPublic } = req.query;
    
    const templates = await enhancedDynamicFormService.getFormTemplates(
      category as string,
      isPublic === 'true' ? true : isPublic === 'false' ? false : undefined
    );

    res.json({
      success: true,
      data: {
        templates,
        categories: [
          { value: 'personal', label: '個人資料' },
          { value: 'employment', label: '工作相關' },
          { value: 'survey', label: '調查問卷' },
          { value: 'feedback', label: '意見回饋' },
          { value: 'general', label: '一般表單' }
        ]
      }
    });
  } catch (error: any) {
    console.error('獲取表單模板錯誤:', error);
    res.status(500).json({
      success: false,
      message: '獲取表單模板失敗'
    });
  }
});

// 從模板創建表單
router.post('/create-from-template', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { templateId, formName } = req.body;
    const createdBy = req.user?.id;

    if (!templateId || !formName) {
      return res.status(400).json({
        success: false,
        message: '缺少必要參數'
      });
    }

    const form = await enhancedDynamicFormService.createFormFromTemplate(
      templateId,
      formName,
      createdBy
    );

    res.json({
      success: true,
      message: '表單創建成功',
      data: { form }
    });
  } catch (error: any) {
    console.error('從模板創建表單錯誤:', error);
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : '創建表單失敗'
    });
  }
});

// 表單拖拽編輯器 - 更新欄位順序
router.put('/:formId/fields/reorder', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;
    const { fieldOrders } = req.body;

    if (!fieldOrders || !Array.isArray(fieldOrders)) {
      return res.status(400).json({
        success: false,
        message: '無效的欄位順序數據'
      });
    }

    const success = await enhancedDynamicFormService.updateFieldOrder(formId, fieldOrders);

    if (success) {
      res.json({
        success: true,
        message: '欄位順序更新成功'
      });
    } else {
      res.status(400).json({
        success: false,
        message: '更新欄位順序失敗'
      });
    }
  } catch (error: any) {
    console.error('更新欄位順序錯誤:', error);
    res.status(500).json({
      success: false,
      message: '更新欄位順序失敗'
    });
  }
});

// 添加條件邏輯
router.post('/fields/:fieldId/conditional-logic', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { fieldId } = req.params;
    const { conditionalLogic } = req.body;

    if (!conditionalLogic || !Array.isArray(conditionalLogic)) {
      return res.status(400).json({
        success: false,
        message: '無效的條件邏輯數據'
      });
    }

    const updatedField = await enhancedDynamicFormService.addConditionalLogic(
      fieldId,
      conditionalLogic
    );

    if (updatedField) {
      res.json({
        success: true,
        message: '條件邏輯添加成功',
        data: { field: updatedField }
      });
    } else {
      res.status(404).json({
        success: false,
        message: '欄位不存在'
      });
    }
  } catch (error: any) {
    console.error('添加條件邏輯錯誤:', error);
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : '添加條件邏輯失敗'
    });
  }
});

// 驗證表單數據（包含條件邏輯）
router.post('/:formId/validate', async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;
    const { formData } = req.body;

    if (!formData) {
      return res.status(400).json({
        success: false,
        message: '缺少表單數據'
      });
    }

    const validationResult = await enhancedDynamicFormService.validateFormWithConditionalLogic(
      formId,
      formData
    );

    res.json({
      success: true,
      data: validationResult
    });
  } catch (error: any) {
    console.error('驗證表單數據錯誤:', error);
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : '驗證表單數據失敗'
    });
  }
});

// 獲取表單分析數據
router.get('/:formId/analytics', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;
    const { startDate, endDate } = req.query;

    let dateRange;
    if (startDate && endDate) {
      dateRange = {
        start: new Date(startDate as string),
        end: new Date(endDate as string)
      };
    }

    const analytics = await enhancedDynamicFormService.getFormAnalytics(formId, dateRange);

    res.json({
      success: true,
      data: analytics
    });
  } catch (error: any) {
    console.error('獲取表單分析錯誤:', error);
    res.status(500).json({
      success: false,
      message: '獲取表單分析失敗'
    });
  }
});

// 創建表單版本
router.post('/:formId/versions', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;
    const { versionNotes } = req.body;
    const createdBy = req.user?.id;

    const newVersion = await enhancedDynamicFormService.createFormVersion(
      formId,
      versionNotes,
      createdBy
    );

    res.json({
      success: true,
      message: '表單版本創建成功',
      data: { form: newVersion }
    });
  } catch (error: any) {
    console.error('創建表單版本錯誤:', error);
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : '創建表單版本失敗'
    });
  }
});

// 獲取表單版本歷史
router.get('/:formId/versions', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;

    const versions = await enhancedDynamicFormService.getFormVersionHistory(formId);

    res.json({
      success: true,
      data: { versions }
    });
  } catch (error: any) {
    console.error('獲取表單版本歷史錯誤:', error);
    res.status(500).json({
      success: false,
      message: '獲取表單版本歷史失敗'
    });
  }
});

// 發布表單版本
router.post('/:formId/publish', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;

    const publishedForm = await enhancedDynamicFormService.publishFormVersion(formId);

    if (publishedForm) {
      res.json({
        success: true,
        message: '表單發布成功',
        data: { form: publishedForm }
      });
    } else {
      res.status(404).json({
        success: false,
        message: '表單不存在'
      });
    }
  } catch (error: any) {
    console.error('發布表單錯誤:', error);
    res.status(500).json({
      success: false,
      message: '發布表單失敗'
    });
  }
});

// 獲取表單統計
router.get('/:formId/statistics', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;

    const statistics = await enhancedDynamicFormService.getFormStatistics(formId);

    res.json({
      success: true,
      data: statistics
    });
  } catch (error: any) {
    console.error('獲取表單統計錯誤:', error);
    res.status(500).json({
      success: false,
      message: '獲取表單統計失敗'
    });
  }
});

// 獲取支援的欄位類型
router.get('/field-types', (req: Request, res: Response) => {
  const fieldTypes = [
    {
      type: 'text',
      label: '文字輸入',
      description: '單行文字輸入欄位',
      icon: 'text',
      category: 'basic'
    },
    {
      type: 'textarea',
      label: '多行文字',
      description: '多行文字輸入欄位',
      icon: 'textarea',
      category: 'basic'
    },
    {
      type: 'number',
      label: '數字',
      description: '數字輸入欄位',
      icon: 'number',
      category: 'basic'
    },
    {
      type: 'email',
      label: '電子郵件',
      description: '電子郵件地址輸入',
      icon: 'email',
      category: 'basic'
    },
    {
      type: 'phone',
      label: '電話號碼',
      description: '電話號碼輸入',
      icon: 'phone',
      category: 'basic'
    },
    {
      type: 'url',
      label: '網址',
      description: '網址輸入欄位',
      icon: 'url',
      category: 'basic'
    },
    {
      type: 'date',
      label: '日期',
      description: '日期選擇器',
      icon: 'calendar',
      category: 'basic'
    },
    {
      type: 'select',
      label: '下拉選單',
      description: '單選下拉選單',
      icon: 'select',
      category: 'choice'
    },
    {
      type: 'multiselect',
      label: '多選下拉',
      description: '多選下拉選單',
      icon: 'multiselect',
      category: 'choice'
    },
    {
      type: 'radio',
      label: '單選按鈕',
      description: '單選按鈕組',
      icon: 'radio',
      category: 'choice'
    },
    {
      type: 'checkbox',
      label: '複選框',
      description: '複選框組',
      icon: 'checkbox',
      category: 'choice'
    },
    {
      type: 'rating',
      label: '評分',
      description: '星級評分欄位',
      icon: 'star',
      category: 'advanced'
    },
    {
      type: 'slider',
      label: '滑桿',
      description: '數值滑桿',
      icon: 'slider',
      category: 'advanced'
    },
    {
      type: 'color',
      label: '顏色選擇',
      description: '顏色選擇器',
      icon: 'color',
      category: 'advanced'
    },
    {
      type: 'file',
      label: '檔案上傳',
      description: '檔案上傳欄位',
      icon: 'upload',
      category: 'advanced'
    }
  ];

  res.json({
    success: true,
    data: {
      fieldTypes,
      categories: [
        { value: 'basic', label: '基本欄位' },
        { value: 'choice', label: '選擇欄位' },
        { value: 'advanced', label: '進階欄位' }
      ]
    }
  });
});

// 獲取條件邏輯選項
router.get('/conditional-logic-options', (req: Request, res: Response) => {
  const conditions = [
    { value: 'equals', label: '等於' },
    { value: 'not_equals', label: '不等於' },
    { value: 'contains', label: '包含' },
    { value: 'not_contains', label: '不包含' },
    { value: 'greater_than', label: '大於' },
    { value: 'less_than', label: '小於' },
    { value: 'is_empty', label: '為空' },
    { value: 'is_not_empty', label: '不為空' }
  ];

  const actions = [
    { value: 'show', label: '顯示欄位' },
    { value: 'hide', label: '隱藏欄位' },
    { value: 'require', label: '設為必填' },
    { value: 'optional', label: '設為選填' },
    { value: 'enable', label: '啟用欄位' },
    { value: 'disable', label: '停用欄位' }
  ];

  res.json({
    success: true,
    data: {
      conditions,
      actions
    }
  });
});

export default router;