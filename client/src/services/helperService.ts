import { HelperProfile, ApiResponse } from '../types';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

// 獲取外傭詳細資料
export const getHelperProfile = async (helperId: string): Promise<ApiResponse<HelperProfile>> => {
  try {
    const response = await fetch(`${API_BASE_URL}/search/helper/${helperId}`, {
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
    return data;
  } catch (error) {
    console.error('Get helper profile error:', error);
    return {
      success: false,
      message: '載入外傭資料失敗，請稍後再試'
    };
  }
};

// 發送訊息給外傭
export const sendMessageToHelper = async (
  helperId: string, 
  message: string
): Promise<ApiResponse<any>> => {
  try {
    const response = await fetch(`${API_BASE_URL}/messages/send`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({
        toUserId: helperId,
        content: message,
        messageType: 'text'
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Send message error:', error);
    return {
      success: false,
      message: '發送訊息失敗，請稍後再試'
    };
  }
};

// 獲取外傭列表（用於搜尋結果等）
export const getHelpersList = async (params?: {
  page?: number;
  limit?: number;
  featured?: boolean;
}): Promise<ApiResponse<{
  helpers: HelperProfile[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}>> => {
  try {
    const queryParams = new URLSearchParams();
    
    if (params?.page) {
      queryParams.append('page', params.page.toString());
    }
    
    if (params?.limit) {
      queryParams.append('limit', params.limit.toString());
    }

    const endpoint = params?.featured ? '/search/featured' : '/search/helpers';
    const url = `${API_BASE_URL}${endpoint}?${queryParams.toString()}`;

    const response = await fetch(url, {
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
    return data;
  } catch (error) {
    console.error('Get helpers list error:', error);
    return {
      success: false,
      message: '載入外傭列表失敗'
    };
  }
};

// 收藏外傭
export const favoriteHelper = async (helperId: string): Promise<ApiResponse<any>> => {
  try {
    const response = await fetch(`${API_BASE_URL}/users/favorites`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({
        helperId
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Favorite helper error:', error);
    return {
      success: false,
      message: '收藏失敗，請稍後再試'
    };
  }
};

// 取消收藏外傭
export const unfavoriteHelper = async (helperId: string): Promise<ApiResponse<any>> => {
  try {
    const response = await fetch(`${API_BASE_URL}/users/favorites/${helperId}`, {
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
    return data;
  } catch (error) {
    console.error('Unfavorite helper error:', error);
    return {
      success: false,
      message: '取消收藏失敗，請稍後再試'
    };
  }
};

// 舉報外傭
export const reportHelper = async (
  helperId: string, 
  reason: string, 
  description?: string
): Promise<ApiResponse<any>> => {
  try {
    const response = await fetch(`${API_BASE_URL}/users/report`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({
        reportedUserId: helperId,
        reason,
        description
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Report helper error:', error);
    return {
      success: false,
      message: '舉報失敗，請稍後再試'
    };
  }
};