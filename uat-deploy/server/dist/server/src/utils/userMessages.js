"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OPERATION_TIPS = exports.formatValidationErrors = exports.getSuccessMessage = exports.getUserFriendlyMessage = exports.SUCCESS_MESSAGES = exports.USER_MESSAGES = void 0;
// 用戶友善的錯誤訊息映射
exports.USER_MESSAGES = {
    // 認證相關
    AUTHENTICATION_ERROR: '登入驗證失敗，請重新登入',
    AUTHORIZATION_ERROR: '您沒有權限執行此操作',
    TOKEN_EXPIRED: '登入已過期，請重新登入',
    TOKEN_INVALID: '登入狀態無效，請重新登入',
    VERIFICATION_CODE_EXPIRED: '驗證碼已過期，請重新獲取',
    VERIFICATION_CODE_INVALID: '驗證碼錯誤，請檢查後重新輸入',
    PHONE_NUMBER_INVALID: '電話號碼格式不正確，請使用國際格式（如：+852 1234 5678）',
    // 用戶相關
    USER_NOT_FOUND: '找不到此用戶，請檢查資料是否正確',
    USER_ALREADY_EXISTS: '此電話號碼已註冊，請直接登入或使用其他號碼',
    PROFILE_INCOMPLETE: '請先完善個人資料',
    PROFILE_NOT_FOUND: '找不到個人資料',
    // 檔案相關
    FILE_TOO_LARGE: '檔案大小超過限制，請選擇較小的檔案（最大 10MB）',
    FILE_TYPE_NOT_SUPPORTED: '不支援此檔案格式，請上傳 JPG、PNG 或 PDF 檔案',
    FILE_UPLOAD_FAILED: '檔案上傳失敗，請檢查網路連接後重試',
    FILE_NOT_FOUND: '找不到指定的檔案',
    IMAGE_PROCESSING_FAILED: '圖片處理失敗，請嘗試上傳其他圖片',
    // OCR 相關
    OCR_PROCESSING_FAILED: '文件識別失敗，請確保文件清晰可見',
    DOCUMENT_VERIFICATION_FAILED: '文件驗證失敗，請上傳清晰的官方文件',
    DOCUMENT_TYPE_NOT_SUPPORTED: '不支援此類型的文件',
    // 搜尋相關
    SEARCH_NO_RESULTS: '沒有找到符合條件的結果，請嘗試調整搜尋條件',
    SEARCH_CRITERIA_INVALID: '搜尋條件無效，請檢查輸入的資料',
    // 訊息相關
    MESSAGE_SEND_FAILED: '訊息發送失敗，請檢查網路連接後重試',
    MESSAGE_NOT_FOUND: '找不到此訊息',
    CONVERSATION_NOT_FOUND: '找不到對話記錄',
    // 外部服務相關
    WHATSAPP_SERVICE_UNAVAILABLE: 'WhatsApp 服務暫時不可用，請稍後再試',
    FACEBOOK_SERVICE_UNAVAILABLE: 'Facebook 登入服務暫時不可用，請嘗試其他登入方式',
    STORAGE_SERVICE_UNAVAILABLE: '檔案儲存服務暫時不可用，請稍後再試',
    // 速率限制
    RATE_LIMIT_EXCEEDED: '操作過於頻繁，請稍後再試',
    VERIFICATION_CODE_RATE_LIMIT: '驗證碼請求過於頻繁，請等待 1 分鐘後再試',
    LOGIN_RATE_LIMIT: '登入嘗試過於頻繁，請等待 5 分鐘後再試',
    // 資料驗證
    VALIDATION_ERROR: '輸入的資料格式不正確，請檢查後重新輸入',
    REQUIRED_FIELD_MISSING: '請填寫所有必填欄位',
    FIELD_TOO_LONG: '輸入的內容過長，請縮短後重新輸入',
    FIELD_TOO_SHORT: '輸入的內容過短，請提供更多資訊',
    // 資料庫相關
    DATABASE_ERROR: '資料處理失敗，請稍後再試',
    DATA_CONFLICT: '資料衝突，請重新整理頁面後再試',
    CONNECTION_ERROR: '連接失敗，請檢查網路連接',
    // 系統相關
    INTERNAL_ERROR: '系統發生錯誤，我們正在處理中，請稍後再試',
    SERVICE_UNAVAILABLE: '服務暫時不可用，請稍後再試',
    MAINTENANCE_MODE: '系統正在維護中，請稍後再試',
    // 權限相關
    INSUFFICIENT_PERMISSIONS: '權限不足，無法執行此操作',
    RESOURCE_ACCESS_DENIED: '無法存取此資源',
    ACCOUNT_SUSPENDED: '帳戶已被暫停，請聯繫客服',
    ACCOUNT_NOT_VERIFIED: '帳戶尚未驗證，請先完成驗證',
    // 業務邏輯相關
    HELPER_PROFILE_REQUIRED: '外傭需要先建立個人檔案',
    EMPLOYER_PROFILE_REQUIRED: '僱主需要先建立個人檔案',
    CONTACT_LIMIT_EXCEEDED: '今日聯繫次數已達上限',
    PROFILE_VERIFICATION_PENDING: '個人資料正在審核中',
    // 網路相關
    NETWORK_ERROR: '網路連接失敗，請檢查網路設定後重試',
    TIMEOUT_ERROR: '請求超時，請重新嘗試',
    CONNECTION_RESET: '連接中斷，請重新嘗試'
};
// 成功訊息
exports.SUCCESS_MESSAGES = {
    // 認證相關
    VERIFICATION_CODE_SENT: '驗證碼已發送到您的 WhatsApp',
    LOGIN_SUCCESS: '登入成功',
    LOGOUT_SUCCESS: '登出成功',
    REGISTRATION_SUCCESS: '註冊成功，歡迎使用我們的服務',
    // 檔案相關
    FILE_UPLOAD_SUCCESS: '檔案上傳成功',
    PROFILE_PHOTO_UPDATED: '個人照片已更新',
    DOCUMENT_UPLOADED: '文件上傳成功',
    DOCUMENT_VERIFIED: '文件驗證成功',
    // 個人資料相關
    PROFILE_UPDATED: '個人資料已更新',
    PROFILE_CREATED: '個人檔案建立成功',
    WORK_EXPERIENCE_ADDED: '工作經驗已新增',
    // 訊息相關
    MESSAGE_SENT: '訊息已發送',
    CONVERSATION_STARTED: '對話已開始',
    // 搜尋相關
    SEARCH_COMPLETED: '搜尋完成',
    RESULTS_FOUND: '找到 {count} 個結果'
};
// 根據錯誤代碼獲取用戶友善訊息
const getUserFriendlyMessage = (errorCode, defaultMessage, context) => {
    const message = exports.USER_MESSAGES[errorCode];
    if (message) {
        // 支援訊息模板變數替換
        if (context) {
            return message.replace(/\{(\w+)\}/g, (match, key) => {
                return context[key] || match;
            });
        }
        return message;
    }
    return defaultMessage || exports.USER_MESSAGES.INTERNAL_ERROR;
};
exports.getUserFriendlyMessage = getUserFriendlyMessage;
// 根據成功代碼獲取成功訊息
const getSuccessMessage = (successCode, context) => {
    const message = exports.SUCCESS_MESSAGES[successCode];
    if (message && context) {
        return message.replace(/\{(\w+)\}/g, (match, key) => {
            return context[key] || match;
        });
    }
    return message || '操作成功';
};
exports.getSuccessMessage = getSuccessMessage;
// 驗證錯誤訊息格式化
const formatValidationErrors = (errors) => {
    if (!errors || errors.length === 0) {
        return exports.USER_MESSAGES.VALIDATION_ERROR;
    }
    const fieldMessages = errors.map(error => {
        const field = getFieldDisplayName(error.path || error.param);
        const message = getValidationMessage(error.msg || error.message, field);
        return `${field}: ${message}`;
    });
    return fieldMessages.join('；');
};
exports.formatValidationErrors = formatValidationErrors;
// 欄位顯示名稱映射
const FIELD_DISPLAY_NAMES = {
    phoneNumber: '電話號碼',
    code: '驗證碼',
    name: '姓名',
    age: '年齡',
    nationality: '國籍',
    languages: '語言能力',
    skills: '技能',
    experience: '工作經驗',
    photos: '照片',
    documents: '文件',
    message: '訊息內容',
    email: '電子郵件',
    password: '密碼'
};
// 獲取欄位顯示名稱
const getFieldDisplayName = (fieldName) => {
    return FIELD_DISPLAY_NAMES[fieldName] || fieldName;
};
// 驗證錯誤訊息映射
const VALIDATION_MESSAGES = {
    required: '此欄位為必填',
    invalid: '格式不正確',
    too_short: '內容過短',
    too_long: '內容過長',
    invalid_format: '格式不正確',
    invalid_phone: '電話號碼格式不正確',
    invalid_email: '電子郵件格式不正確',
    file_too_large: '檔案過大',
    file_type_invalid: '檔案格式不支援'
};
// 獲取驗證錯誤訊息
const getValidationMessage = (errorType, fieldName) => {
    return VALIDATION_MESSAGES[errorType] || errorType;
};
// 操作提示訊息
exports.OPERATION_TIPS = {
    PHONE_NUMBER_FORMAT: '請使用國際格式，例如：+852 1234 5678',
    VERIFICATION_CODE_HELP: '請檢查您的 WhatsApp 訊息，驗證碼有效期為 5 分鐘',
    PHOTO_UPLOAD_TIPS: '建議上傳清晰的正面照片，檔案大小不超過 10MB',
    DOCUMENT_UPLOAD_TIPS: '請上傳清晰的官方文件照片，確保文字清楚可見',
    PROFILE_COMPLETION_TIPS: '完整的個人資料有助於提高匹配成功率',
    SEARCH_TIPS: '使用多個篩選條件可以找到更符合需求的結果'
};
exports.default = {
    USER_MESSAGES: exports.USER_MESSAGES,
    SUCCESS_MESSAGES: exports.SUCCESS_MESSAGES,
    getUserFriendlyMessage: exports.getUserFriendlyMessage,
    getSuccessMessage: exports.getSuccessMessage,
    formatValidationErrors: exports.formatValidationErrors,
    OPERATION_TIPS: exports.OPERATION_TIPS
};
//# sourceMappingURL=userMessages.js.map