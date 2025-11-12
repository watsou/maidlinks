"use strict";
// 共享類型定義
Object.defineProperty(exports, "__esModule", { value: true });
exports.ACCURACY_LEVELS = exports.LOCATION_TYPES = exports.CONTENT_TYPES = exports.FORM_FIELD_TYPES = exports.PERSONALITY_TYPES = exports.NATIONALITIES = exports.HELPER_SKILLS = exports.SUPPORTED_LANGUAGES = exports.PLATFORM_LANGUAGES = exports.REFRESH_TOKEN_EXPIRY = exports.JWT_EXPIRY = exports.VERIFICATION_CODE_EXPIRY = exports.USER_TYPES = void 0;
// 常數定義
exports.USER_TYPES = {
    EMPLOYER: 'employer',
    HELPER: 'helper',
};
exports.VERIFICATION_CODE_EXPIRY = 5 * 60 * 1000; // 5 分鐘
exports.JWT_EXPIRY = '1h';
exports.REFRESH_TOKEN_EXPIRY = '7d';
// 統一的平台語言配置
exports.PLATFORM_LANGUAGES = {
    'zh-TW': { name: 'Traditional Chinese', native: '繁體中文', default: true },
    'en-US': { name: 'English (US)', native: 'English', default: false },
    'id-ID': { name: 'Indonesian', native: 'Bahasa Indonesia', default: false },
    'th-TH': { name: 'Thai', native: 'ไทย', default: false },
    'vi-VN': { name: 'Vietnamese', native: 'Tiếng Việt', default: false },
    'my-MM': { name: 'Myanmar', native: 'မြန်မာ', default: false }
};
exports.SUPPORTED_LANGUAGES = Object.keys(exports.PLATFORM_LANGUAGES);
exports.HELPER_SKILLS = [
    'cooking', 'cleaning', 'childcare', 'eldercare',
    'pet_care', 'gardening', 'laundry', 'ironing'
];
exports.NATIONALITIES = [
    'Philippines', 'Indonesia', 'Myanmar', 'Thailand',
    'Vietnam', 'Sri Lanka', 'India', 'Bangladesh'
];
// 新增常數
exports.PERSONALITY_TYPES = [
    'ENFP', 'ENFJ', 'ENTP', 'ENTJ',
    'ESFP', 'ESFJ', 'ESTP', 'ESTJ',
    'INFP', 'INFJ', 'INTP', 'INTJ',
    'ISFP', 'ISFJ', 'ISTP', 'ISTJ'
];
exports.FORM_FIELD_TYPES = [
    'text', 'number', 'select', 'multiselect',
    'checkbox', 'radio', 'textarea', 'date', 'file'
];
exports.CONTENT_TYPES = [
    'label', 'option', 'message', 'description', 'help_text'
];
exports.LOCATION_TYPES = [
    'ip_based', 'gps', 'manual', 'inferred'
];
exports.ACCURACY_LEVELS = [
    'country', 'region', 'city', 'precise'
];
//# sourceMappingURL=index.js.map