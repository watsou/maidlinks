"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ValidationError = exports.validateEmail = exports.validatePhoneNumber = exports.validate = exports.paginationSchema = exports.uuidSchema = exports.fileUploadSchema = exports.messageSchema = exports.searchCriteriaSchema = exports.employerPreferencesSchema = exports.helperProfileSchema = exports.userTypeSchema = exports.verificationCodeSchema = exports.phoneNumberSchema = void 0;
const joi_1 = __importDefault(require("joi"));
const types_1 = require("@shared/types");
// 電話號碼驗證
exports.phoneNumberSchema = joi_1.default.string()
    .pattern(/^\+[1-9]\d{1,14}$/)
    .required()
    .messages({
    'string.pattern.base': '請輸入有效的國際電話號碼格式（例如：+852 1234 5678）',
    'any.required': '電話號碼為必填項目'
});
// 驗證碼驗證
exports.verificationCodeSchema = joi_1.default.string()
    .length(6)
    .pattern(/^\d{6}$/)
    .required()
    .messages({
    'string.length': '驗證碼必須是 6 位數字',
    'string.pattern.base': '驗證碼只能包含數字',
    'any.required': '驗證碼為必填項目'
});
// 用戶類型驗證
exports.userTypeSchema = joi_1.default.string()
    .valid('employer', 'helper')
    .required()
    .messages({
    'any.only': '用戶類型必須是 employer 或 helper',
    'any.required': '用戶類型為必填項目'
});
// 外傭檔案驗證
exports.helperProfileSchema = joi_1.default.object({
    name: joi_1.default.string()
        .min(2)
        .max(100)
        .required()
        .messages({
        'string.min': '姓名至少需要 2 個字符',
        'string.max': '姓名不能超過 100 個字符',
        'any.required': '姓名為必填項目'
    }),
    age: joi_1.default.number()
        .integer()
        .min(18)
        .max(65)
        .optional()
        .messages({
        'number.min': '年齡必須至少 18 歲',
        'number.max': '年齡不能超過 65 歲',
        'number.integer': '年齡必須是整數'
    }),
    nationality: joi_1.default.string()
        .valid(...types_1.NATIONALITIES)
        .optional()
        .messages({
        'any.only': '請選擇有效的國籍'
    }),
    languages: joi_1.default.array()
        .items(joi_1.default.string().valid(...types_1.SUPPORTED_LANGUAGES))
        .optional()
        .messages({
        'array.includes': '請選擇有效的語言'
    }),
    yearsOfExperience: joi_1.default.number()
        .integer()
        .min(0)
        .max(50)
        .optional()
        .messages({
        'number.min': '工作經驗不能為負數',
        'number.max': '工作經驗不能超過 50 年',
        'number.integer': '工作經驗必須是整數'
    }),
    skills: joi_1.default.array()
        .items(joi_1.default.string().valid(...types_1.HELPER_SKILLS))
        .optional()
        .messages({
        'array.includes': '請選擇有效的技能'
    }),
    bio: joi_1.default.string()
        .max(1000)
        .optional()
        .messages({
        'string.max': '個人簡介不能超過 1000 個字符'
    }),
    hourlyRate: joi_1.default.number()
        .positive()
        .precision(2)
        .optional()
        .messages({
        'number.positive': '時薪必須是正數',
        'number.precision': '時薪最多只能有 2 位小數'
    }),
    availability: joi_1.default.string()
        .max(500)
        .optional()
        .messages({
        'string.max': '可工作時間說明不能超過 500 個字符'
    })
});
// 僱主偏好驗證
exports.employerPreferencesSchema = joi_1.default.object({
    helperNationality: joi_1.default.array()
        .items(joi_1.default.string().valid(...types_1.NATIONALITIES))
        .optional(),
    requiredSkills: joi_1.default.array()
        .items(joi_1.default.string().valid(...types_1.HELPER_SKILLS))
        .required()
        .messages({
        'any.required': '請至少選擇一項所需技能'
    }),
    experienceLevel: joi_1.default.string()
        .valid('beginner', 'intermediate', 'experienced')
        .required()
        .messages({
        'any.only': '請選擇有效的經驗等級',
        'any.required': '經驗等級為必填項目'
    }),
    languages: joi_1.default.array()
        .items(joi_1.default.string().valid(...types_1.SUPPORTED_LANGUAGES))
        .required()
        .messages({
        'any.required': '請至少選擇一種語言要求'
    })
});
// 搜尋條件驗證
exports.searchCriteriaSchema = joi_1.default.object({
    name: joi_1.default.string()
        .max(100)
        .optional(),
    nationality: joi_1.default.array()
        .items(joi_1.default.string().valid(...types_1.NATIONALITIES))
        .optional(),
    ageRange: joi_1.default.object({
        min: joi_1.default.number().integer().min(18).max(65).required(),
        max: joi_1.default.number().integer().min(18).max(65).required()
    })
        .optional()
        .custom((value, helpers) => {
        if (value.min > value.max) {
            return helpers.error('ageRange.invalid');
        }
        return value;
    })
        .messages({
        'ageRange.invalid': '最小年齡不能大於最大年齡'
    }),
    experienceLevel: joi_1.default.string()
        .valid('beginner', 'intermediate', 'experienced')
        .optional(),
    skills: joi_1.default.array()
        .items(joi_1.default.string().valid(...types_1.HELPER_SKILLS))
        .optional(),
    languages: joi_1.default.array()
        .items(joi_1.default.string().valid(...types_1.SUPPORTED_LANGUAGES))
        .optional(),
    minReplyRate: joi_1.default.number()
        .min(0)
        .max(100)
        .optional()
        .messages({
        'number.min': '最低回覆率不能小於 0',
        'number.max': '最低回覆率不能大於 100'
    }),
    page: joi_1.default.number()
        .integer()
        .min(1)
        .default(1)
        .optional(),
    limit: joi_1.default.number()
        .integer()
        .min(1)
        .max(50)
        .default(20)
        .optional()
});
// 訊息內容驗證
exports.messageSchema = joi_1.default.object({
    toUserId: joi_1.default.string()
        .uuid()
        .required()
        .messages({
        'string.uuid': '收件人 ID 格式無效',
        'any.required': '收件人 ID 為必填項目'
    }),
    content: joi_1.default.string()
        .min(1)
        .max(1000)
        .required()
        .messages({
        'string.min': '訊息內容不能為空',
        'string.max': '訊息內容不能超過 1000 個字符',
        'any.required': '訊息內容為必填項目'
    }),
    messageType: joi_1.default.string()
        .valid('text', 'image', 'document')
        .default('text')
        .optional()
});
// 檔案上傳驗證
exports.fileUploadSchema = joi_1.default.object({
    fieldname: joi_1.default.string().required(),
    originalname: joi_1.default.string().required(),
    encoding: joi_1.default.string().required(),
    mimetype: joi_1.default.string()
        .valid('image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
        .required()
        .messages({
        'any.only': '不支援的檔案格式'
    }),
    size: joi_1.default.number()
        .max(10 * 1024 * 1024) // 10MB
        .required()
        .messages({
        'number.max': '檔案大小不能超過 10MB'
    })
});
// 通用 UUID 驗證
exports.uuidSchema = joi_1.default.string()
    .uuid()
    .required()
    .messages({
    'string.uuid': 'ID 格式無效',
    'any.required': 'ID 為必填項目'
});
// 分頁參數驗證
exports.paginationSchema = joi_1.default.object({
    page: joi_1.default.number()
        .integer()
        .min(1)
        .default(1)
        .optional(),
    limit: joi_1.default.number()
        .integer()
        .min(1)
        .max(100)
        .default(20)
        .optional()
});
// 驗證函數
const validate = (schema, data) => {
    const { error, value } = schema.validate(data, {
        abortEarly: false,
        stripUnknown: true
    });
    if (error) {
        const errors = error.details.map((detail) => ({
            field: detail.path.join('.'),
            message: detail.message
        }));
        throw new ValidationError('驗證失敗', errors);
    }
    return value;
};
exports.validate = validate;
// 電話號碼驗證函數
const validatePhoneNumber = (phoneNumber) => {
    const phoneRegex = /^\+[1-9]\d{1,14}$/;
    return phoneRegex.test(phoneNumber);
};
exports.validatePhoneNumber = validatePhoneNumber;
// Email 驗證函數
const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};
exports.validateEmail = validateEmail;
// 自定義驗證錯誤類別
class ValidationError extends Error {
    constructor(message, errors) {
        super(message);
        this.name = 'ValidationError';
        this.errors = errors;
    }
}
exports.ValidationError = ValidationError;
//# sourceMappingURL=validation.js.map