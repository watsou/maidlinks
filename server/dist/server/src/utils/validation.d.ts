import Joi from 'joi';
export declare const phoneNumberSchema: Joi.StringSchema<string>;
export declare const verificationCodeSchema: Joi.StringSchema<string>;
export declare const userTypeSchema: Joi.StringSchema<string>;
export declare const helperProfileSchema: Joi.ObjectSchema<any>;
export declare const employerPreferencesSchema: Joi.ObjectSchema<any>;
export declare const searchCriteriaSchema: Joi.ObjectSchema<any>;
export declare const messageSchema: Joi.ObjectSchema<any>;
export declare const fileUploadSchema: Joi.ObjectSchema<any>;
export declare const uuidSchema: Joi.StringSchema<string>;
export declare const paginationSchema: Joi.ObjectSchema<any>;
export declare const validate: (schema: Joi.Schema, data: any) => any;
export declare const validatePhoneNumber: (phoneNumber: string) => boolean;
export declare const validateEmail: (email: string) => boolean;
export declare class ValidationError extends Error {
    errors: Array<{
        field: string;
        message: string;
    }>;
    constructor(message: string, errors: Array<{
        field: string;
        message: string;
    }>);
}
//# sourceMappingURL=validation.d.ts.map