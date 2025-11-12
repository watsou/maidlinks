// 模型統一導出
export { UserModel } from './User';
export { HelperProfileModel } from './HelperProfile';
export { EmployerProfileModel } from './EmployerProfile';
export { VerificationCodeModel } from './VerificationCode';

// 重新導出類型
export type {
  User,
  HelperProfile,
  EmployerProfile,
  JobHistory,
  Photo,
  Document,
  ContactRecord,
  VerificationStatus,
  OCRResult
} from '@shared/types';