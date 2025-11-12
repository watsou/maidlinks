import { 
  ContactInfo, 
  ContactUnlockRecord, 
  UnlockStats, 
  UnlockContactRequest,
  UnlockContactResponse,
  UnlockedContactsList,
  ContactUnlockStatus,
  MultipleUnlockStatusRequest,
  MultipleUnlockStatusResponse
} from '../types/contact';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

class ContactService {
  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('authToken');
    return {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` })
    };
  }

  /**
   * 解鎖外傭聯繫方式
   */
  async unlockContact(request: UnlockContactRequest): Promise<UnlockContactResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/contacts/unlock`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(request)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || '解鎖聯繫方式失敗');
      }

      return {
        success: data.success,
        unlockRecord: data.data?.unlockRecord,
        contactInfo: data.data?.contactInfo,
        message: data.message
      };
    } catch (error: any) {
      console.error('Failed to unlock contact:', error);
      return {
        success: false,
        message: error.message || '解鎖聯繫方式失敗'
      };
    }
  }

  /**
   * 獲取外傭聯繫方式
   */
  async getHelperContactInfo(helperId: string): Promise<ContactInfo> {
    try {
      const response = await fetch(`${API_BASE_URL}/contacts/${helperId}`, {
        method: 'GET',
        headers: this.getAuthHeaders()
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || '獲取聯繫方式失敗');
      }

      return data.data;
    } catch (error: any) {
      console.error('Failed to get helper contact info:', error);
      return {
        isUnlocked: false
      };
    }
  }

  /**
   * 檢查聯繫方式解鎖狀態
   */
  async checkUnlockStatus(helperId: string): Promise<ContactUnlockStatus> {
    try {
      const response = await fetch(`${API_BASE_URL}/contacts/${helperId}/status`, {
        method: 'GET',
        headers: this.getAuthHeaders()
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || '檢查解鎖狀態失敗');
      }

      return data.data;
    } catch (error: any) {
      console.error('Failed to check unlock status:', error);
      return {
        isUnlocked: false,
        helperId
      };
    }
  }

  /**
   * 獲取已解鎖的聯繫方式列表
   */
  async getUnlockedContacts(limit: number = 20, offset: number = 0): Promise<UnlockedContactsList> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/contacts/unlocked?limit=${limit}&offset=${offset}`,
        {
          method: 'GET',
          headers: this.getAuthHeaders()
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || '獲取已解鎖聯繫方式列表失敗');
      }

      return data.data;
    } catch (error: any) {
      console.error('Failed to get unlocked contacts:', error);
      return {
        contacts: [],
        total: 0,
        hasMore: false
      };
    }
  }

  /**
   * 獲取解鎖統計
   */
  async getUnlockStats(): Promise<UnlockStats> {
    try {
      const response = await fetch(`${API_BASE_URL}/contacts/stats`, {
        method: 'GET',
        headers: this.getAuthHeaders()
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || '獲取解鎖統計失敗');
      }

      return data.data;
    } catch (error: any) {
      console.error('Failed to get unlock stats:', error);
      return {
        totalUnlocks: 0,
        activeUnlocks: 0,
        unlocksByMethod: {}
      };
    }
  }

  /**
   * 批量檢查多個外傭的解鎖狀態
   */
  async checkMultipleUnlockStatus(request: MultipleUnlockStatusRequest): Promise<MultipleUnlockStatusResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/contacts/check-multiple`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(request)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || '批量檢查解鎖狀態失敗');
      }

      return data.data;
    } catch (error: any) {
      console.error('Failed to check multiple unlock status:', error);
      
      // 返回所有為 false 的結果
      const result: MultipleUnlockStatusResponse = {};
      request.helperIds.forEach(helperId => {
        result[helperId] = false;
      });
      return result;
    }
  }

  /**
   * 格式化聯繫方式顯示
   */
  formatContactInfo(contactInfo: ContactInfo): {
    displayPhone?: string;
    displayEmail?: string;
    displayWhatsApp?: string;
  } {
    if (!contactInfo.isUnlocked) {
      return {};
    }

    return {
      displayPhone: contactInfo.phoneNumber ? this.formatPhoneNumber(contactInfo.phoneNumber) : undefined,
      displayEmail: contactInfo.email,
      displayWhatsApp: contactInfo.whatsappNumber ? this.formatPhoneNumber(contactInfo.whatsappNumber) : contactInfo.phoneNumber ? this.formatPhoneNumber(contactInfo.phoneNumber) : undefined
    };
  }

  /**
   * 格式化電話號碼顯示
   */
  private formatPhoneNumber(phoneNumber: string): string {
    // 移除所有非數字字符
    const cleaned = phoneNumber.replace(/\D/g, '');
    
    // 如果是國際號碼格式
    if (cleaned.startsWith('852') || cleaned.startsWith('86') || cleaned.startsWith('65')) {
      return `+${cleaned}`;
    }
    
    // 如果已經有 + 號，直接返回
    if (phoneNumber.startsWith('+')) {
      return phoneNumber;
    }
    
    // 默認格式
    return phoneNumber;
  }

  /**
   * 檢查是否需要續費提醒
   */
  shouldShowRenewalReminder(contactInfo: ContactInfo): boolean {
    if (!contactInfo.isUnlocked || !contactInfo.subscriptionEndDate) {
      return false;
    }

    const daysRemaining = Math.ceil(
      (new Date(contactInfo.subscriptionEndDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );

    return daysRemaining <= 3 && daysRemaining > 0;
  }

  /**
   * 獲取續費提醒訊息
   */
  getRenewalReminderMessage(contactInfo: ContactInfo): string {
    if (!contactInfo.subscriptionEndDate) {
      return '';
    }

    const daysRemaining = Math.ceil(
      (new Date(contactInfo.subscriptionEndDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );

    if (daysRemaining <= 0) {
      return '您的訂閱已過期，請續費以繼續使用聯繫方式';
    } else if (daysRemaining === 1) {
      return '您的訂閱將於明天到期，請及時續費';
    } else if (daysRemaining <= 3) {
      return `您的訂閱將於 ${daysRemaining} 天後到期，請及時續費`;
    }

    return '';
  }
}

export const contactService = new ContactService();
export default contactService;