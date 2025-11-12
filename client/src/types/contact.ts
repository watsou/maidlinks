export interface ContactInfo {
  phoneNumber?: string;
  email?: string;
  whatsappNumber?: string;
  isUnlocked: boolean;
  unlockedAt?: Date;
  subscriptionEndDate?: Date;
}

export interface ContactUnlockRecord {
  id: string;
  employerId: string;
  helperId: string;
  subscriptionId: string;
  contactMethod: 'phone' | 'email' | 'whatsapp';
  unlockedAt: Date;
  isActive: boolean;
  createdAt: Date;
  helperName?: string;
  helperPhone?: string;
}

export interface UnlockStats {
  totalUnlocks: number;
  activeUnlocks: number;
  unlocksByMethod: Record<string, number>;
  remainingUnlocks?: number;
}

export interface UnlockContactRequest {
  helperId: string;
  contactMethod?: 'phone' | 'email' | 'whatsapp';
}

export interface UnlockContactResponse {
  success: boolean;
  unlockRecord?: ContactUnlockRecord;
  contactInfo?: ContactInfo;
  message: string;
}

export interface UnlockedContactsList {
  contacts: ContactUnlockRecord[];
  total: number;
  hasMore: boolean;
}

export interface ContactUnlockStatus {
  isUnlocked: boolean;
  helperId: string;
}

export interface MultipleUnlockStatusRequest {
  helperIds: string[];
}

export interface MultipleUnlockStatusResponse {
  [helperId: string]: boolean;
}

export interface RenewalReminder {
  subscriptionEndDate: Date;
  activeUnlocks: number;
  daysRemaining: number;
  message: string;
}