const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

export interface UserListItem {
  id: string;
  phoneNumber: string;
  userType: 'employer' | 'helper';
  isVerified: boolean;
  createdAt: Date;
  lastLoginAt: Date;
  profileComplete?: boolean;
  subscriptionStatus?: 'active' | 'expired' | 'none';
  helperName?: string;
}

export interface UserListResponse {
  users: UserListItem[];
  total: number;
  page: number;
  totalPages: number;
}

export interface UserDetail {
  id: string;
  phoneNumber: string;
  userType: 'employer' | 'helper';
  isVerified: boolean;
  createdAt: Date;
  lastLoginAt: Date;
  profile?: {
    name?: string;
    age?: number;
    nationality?: string;
    languages?: string[];
    skills?: string[];
    yearsOfExperience?: number;
    verificationStatus?: any;
    photos?: any[];
    documents?: any[];
  };
  subscription?: {
    id: string;
    planType: string;
    status: string;
    startDate: Date;
    endDate: Date;
    amount: number;
  };
  activity?: {
    messagesSent: number;
    messagesReceived: number;
    searchesPerformed: number;
    profileViews: number;
    lastActivity: Date;
  };
}

export interface ContentModerationItem {
  id: string;
  type: 'profile' | 'document' | 'photo' | 'message';
  userId: string;
  userName: string;
  content: any;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: Date;
  reviewedAt?: Date;
  reviewedBy?: string;
  reason?: string;
}

export interface DashboardStats {
  users: {
    total: number;
    employers: number;
    helpers: number;
    verified: number;
    newThisMonth: number;
    activeThisWeek: number;
  };
  profiles: {
    totalHelperProfiles: number;
    verifiedHelpers: number;
    profileCompleteness: {
      complete: number;
      incomplete: number;
      averageCompleteness: number;
    };
  };
  subscriptions: {
    activeSubscriptions: number;
    totalRevenue: number;
    monthlyRevenue: number;
    expiringSubscriptions: number;
  };
  activity: {
    totalMessages: number;
    messagesThisWeek: number;
    totalSearches: number;
    searchesThisWeek: number;
  };
  system: {
    serverStatus: 'healthy' | 'warning' | 'error';
    databaseConnections: number;
    uptime: number;
    lastBackup?: Date;
  };
}

export interface SystemHealth {
  status: 'healthy' | 'warning' | 'error';
  checks: {
    database: boolean;
    redis: boolean;
    whatsapp: boolean;
    storage: boolean;
  };
  metrics: {
    responseTime: number;
    memoryUsage: number;
    cpuUsage: number;
  };
}

class AdminService {
  /**
   * 獲取儀表板統計數據
   */
  async getDashboardStats(): Promise<DashboardStats> {
    const response = await fetch(`${API_BASE_URL}/admin/dashboard/stats`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to fetch dashboard stats');
    }
    
    return data.data;
  }

  /**
   * 獲取系統健康狀態
   */
  async getSystemHealth(): Promise<SystemHealth> {
    const response = await fetch(`${API_BASE_URL}/admin/system/health`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to fetch system health');
    }
    
    return data.data;
  }

  /**
   * 獲取用戶列表
   */
  async getUserList(options: {
    page?: number;
    limit?: number;
    userType?: 'employer' | 'helper';
    verified?: boolean;
    search?: string;
  } = {}): Promise<UserListResponse> {
    const params = new URLSearchParams();
    
    if (options.page) params.append('page', options.page.toString());
    if (options.limit) params.append('limit', options.limit.toString());
    if (options.userType) params.append('userType', options.userType);
    if (options.verified !== undefined) params.append('verified', options.verified.toString());
    if (options.search) params.append('search', options.search);

    const response = await fetch(`${API_BASE_URL}/admin/users?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to fetch user list');
    }
    
    return data.data;
  }

  /**
   * 獲取用戶詳細資訊
   */
  async getUserDetail(userId: string): Promise<UserDetail> {
    const response = await fetch(`${API_BASE_URL}/admin/users/${userId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to fetch user detail');
    }
    
    return data.data;
  }

  /**
   * 更新用戶狀態
   */
  async updateUserStatus(userId: string, action: 'verify' | 'suspend' | 'activate'): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/admin/users/${userId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({ action })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to update user status');
    }
  }

  /**
   * 獲取待審核內容列表
   */
  async getContentModerationList(options: {
    page?: number;
    limit?: number;
    type?: 'profile' | 'document' | 'photo' | 'message';
    status?: 'pending' | 'approved' | 'rejected';
  } = {}): Promise<{
    items: ContentModerationItem[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const params = new URLSearchParams();
    
    if (options.page) params.append('page', options.page.toString());
    if (options.limit) params.append('limit', options.limit.toString());
    if (options.type) params.append('type', options.type);
    if (options.status) params.append('status', options.status);

    const response = await fetch(`${API_BASE_URL}/admin/content/moderation?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to fetch moderation list');
    }
    
    return data.data;
  }

  /**
   * 審核內容
   */
  async moderateContent(itemId: string, action: 'approve' | 'reject', reason?: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/admin/content/moderation/${itemId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({ action, reason })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to moderate content');
    }
  }

  /**
   * 獲取客服詢問列表
   */
  async getCustomerInquiries(options: {
    page?: number;
    limit?: number;
    status?: 'open' | 'in_progress' | 'resolved';
    priority?: 'low' | 'medium' | 'high';
  } = {}): Promise<{
    inquiries: Array<{
      id: string;
      userId: string;
      userName: string;
      subject: string;
      message: string;
      status: 'open' | 'in_progress' | 'resolved';
      priority: 'low' | 'medium' | 'high';
      createdAt: Date;
      updatedAt: Date;
      assignedTo?: string;
    }>;
    total: number;
    page: number;
    totalPages: number;
  }> {
    const params = new URLSearchParams();
    
    if (options.page) params.append('page', options.page.toString());
    if (options.limit) params.append('limit', options.limit.toString());
    if (options.status) params.append('status', options.status);
    if (options.priority) params.append('priority', options.priority);

    const response = await fetch(`${API_BASE_URL}/admin/customer/inquiries?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to fetch customer inquiries');
    }
    
    return data.data;
  }

  /**
   * 回覆客服詢問
   */
  async replyToInquiry(inquiryId: string, message: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/admin/customer/inquiries/${inquiryId}/reply`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({ message })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to reply to inquiry');
    }
  }

  /**
   * 更新詢問狀態
   */
  async updateInquiryStatus(inquiryId: string, status: 'open' | 'in_progress' | 'resolved'): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/admin/customer/inquiries/${inquiryId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({ status })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to update inquiry status');
    }
  }

  // ==================== 報表和統計功能 ====================

  /**
   * 獲取可用的報表類型
   */
  async getReportTypes(): Promise<Array<{
    type: string;
    name: string;
    description: string;
  }>> {
    const response = await fetch(`${API_BASE_URL}/admin/reports/types`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to fetch report types');
    }
    
    return data.data;
  }

  /**
   * 生成用戶報表
   */
  async generateUserReport(filters: {
    startDate?: string;
    endDate?: string;
    userType?: 'employer' | 'helper';
  } = {}): Promise<any> {
    const params = new URLSearchParams();
    
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    if (filters.userType) params.append('userType', filters.userType);

    const response = await fetch(`${API_BASE_URL}/admin/reports/users?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to generate user report');
    }
    
    return data.data;
  }

  /**
   * 生成訂閱報表
   */
  async generateSubscriptionReport(filters: {
    startDate?: string;
    endDate?: string;
    subscriptionPlan?: string;
  } = {}): Promise<any> {
    const params = new URLSearchParams();
    
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    if (filters.subscriptionPlan) params.append('subscriptionPlan', filters.subscriptionPlan);

    const response = await fetch(`${API_BASE_URL}/admin/reports/subscriptions?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to generate subscription report');
    }
    
    return data.data;
  }

  /**
   * 生成活動報表
   */
  async generateActivityReport(filters: {
    startDate?: string;
    endDate?: string;
  } = {}): Promise<any> {
    const params = new URLSearchParams();
    
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);

    const response = await fetch(`${API_BASE_URL}/admin/reports/activity?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to generate activity report');
    }
    
    return data.data;
  }

  /**
   * 生成檔案報表
   */
  async generateProfileReport(filters: {
    startDate?: string;
    endDate?: string;
    nationality?: string;
  } = {}): Promise<any> {
    const params = new URLSearchParams();
    
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    if (filters.nationality) params.append('nationality', filters.nationality);

    const response = await fetch(`${API_BASE_URL}/admin/reports/profiles?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to generate profile report');
    }
    
    return data.data;
  }

  /**
   * 生成系統報表
   */
  async generateSystemReport(): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/admin/reports/system`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to generate system report');
    }
    
    return data.data;
  }

  /**
   * 匯出報表
   */
  async exportReport(options: {
    reportType: string;
    format: 'csv' | 'json' | 'pdf';
    filters?: any;
    includeCharts?: boolean;
  }): Promise<{ filePath: string; message: string }> {
    const response = await fetch(`${API_BASE_URL}/admin/reports/export`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify(options)
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to export report');
    }
    
    return data.data;
  }

  // ==================== 排程報表管理 ====================

  /**
   * 獲取排程報表列表
   */
  async getScheduledReports(options: {
    page?: number;
    limit?: number;
    isActive?: boolean;
  } = {}): Promise<{
    reports: Array<{
      id: string;
      name: string;
      reportType: string;
      schedule: string;
      format: string;
      filters?: any;
      recipients: string[];
      isActive: boolean;
      lastRun?: Date;
      nextRun?: Date;
      createdAt: Date;
    }>;
    total: number;
    page: number;
    totalPages: number;
  }> {
    const params = new URLSearchParams();
    
    if (options.page) params.append('page', options.page.toString());
    if (options.limit) params.append('limit', options.limit.toString());
    if (options.isActive !== undefined) params.append('isActive', options.isActive.toString());

    const response = await fetch(`${API_BASE_URL}/admin/reports/scheduled?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to fetch scheduled reports');
    }
    
    return data.data;
  }

  /**
   * 創建排程報表
   */
  async createScheduledReport(reportData: {
    name: string;
    reportType: string;
    schedule: string;
    format: string;
    filters?: any;
    recipients: string[];
    isActive: boolean;
  }): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/admin/reports/scheduled`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify(reportData)
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to create scheduled report');
    }
    
    return data.data;
  }

  /**
   * 更新排程報表
   */
  async updateScheduledReport(reportId: string, updates: any): Promise<any> {
    const response = await fetch(`${API_BASE_URL}/admin/reports/scheduled/${reportId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify(updates)
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to update scheduled report');
    }
    
    return data.data;
  }

  /**
   * 刪除排程報表
   */
  async deleteScheduledReport(reportId: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/admin/reports/scheduled/${reportId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to delete scheduled report');
    }
  }

  /**
   * 手動執行排程報表
   */
  async executeScheduledReport(reportId: string): Promise<string> {
    const response = await fetch(`${API_BASE_URL}/admin/reports/scheduled/${reportId}/execute`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to execute scheduled report');
    }
    
    return data.message;
  }

  /**
   * 獲取報表執行歷史
   */
  async getReportExecutions(scheduledReportId?: string, options: {
    page?: number;
    limit?: number;
  } = {}): Promise<{
    executions: Array<{
      id: string;
      scheduledReportId: string;
      status: 'running' | 'completed' | 'failed';
      startTime: Date;
      endTime?: Date;
      filePath?: string;
      errorMessage?: string;
      fileSize?: number;
    }>;
    total: number;
    page: number;
    totalPages: number;
  }> {
    const params = new URLSearchParams();
    
    if (scheduledReportId) params.append('scheduledReportId', scheduledReportId);
    if (options.page) params.append('page', options.page.toString());
    if (options.limit) params.append('limit', options.limit.toString());

    const response = await fetch(`${API_BASE_URL}/admin/reports/executions?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to fetch report executions');
    }
    
    return data.data;
  }

  /**
   * 獲取 Cron 表達式範例
   */
  async getCronExamples(): Promise<Array<{
    expression: string;
    description: string;
  }>> {
    const response = await fetch(`${API_BASE_URL}/admin/reports/cron-examples`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to fetch cron examples');
    }
    
    return data.data;
  }

  /**
   * 清理舊報表檔案
   */
  async cleanupOldReports(daysToKeep: number = 30): Promise<{ deletedCount: number }> {
    const response = await fetch(`${API_BASE_URL}/admin/reports/cleanup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({ daysToKeep })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || 'Failed to cleanup old reports');
    }
    
    return data.data;
  }
}

export const adminService = new AdminService();