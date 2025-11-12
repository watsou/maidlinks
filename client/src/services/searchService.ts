import { SearchCriteria, SearchResult, ApiResponse } from '../types';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

export interface SearchResponse {
  results: SearchResult[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// 搜尋外傭
export const searchHelpers = async (criteria: SearchCriteria & { 
  page?: number; 
  limit?: number; 
}): Promise<ApiResponse<SearchResponse>> => {
  try {
    const queryParams = new URLSearchParams();
    
    // 處理搜尋條件
    if (criteria.name) {
      queryParams.append('name', criteria.name);
    }
    
    if (criteria.nationality && criteria.nationality.length > 0) {
      criteria.nationality.forEach(nat => queryParams.append('nationality', nat));
    }
    
    if (criteria.ageRange) {
      queryParams.append('minAge', criteria.ageRange.min.toString());
      queryParams.append('maxAge', criteria.ageRange.max.toString());
    }
    
    if (criteria.experienceLevel) {
      queryParams.append('experienceLevel', criteria.experienceLevel);
    }
    
    if (criteria.skills && criteria.skills.length > 0) {
      criteria.skills.forEach(skill => queryParams.append('skills', skill));
    }
    
    if (criteria.languages && criteria.languages.length > 0) {
      criteria.languages.forEach(lang => queryParams.append('languages', lang));
    }
    
    if (criteria.minReplyRate !== undefined) {
      queryParams.append('minReplyRate', criteria.minReplyRate.toString());
    }
    
    // 分頁參數
    if (criteria.page) {
      queryParams.append('page', criteria.page.toString());
    }
    
    if (criteria.limit) {
      queryParams.append('limit', criteria.limit.toString());
    }

    const response = await fetch(`${API_BASE_URL}/search/helpers?${queryParams.toString()}`, {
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
    console.error('Search helpers error:', error);
    return {
      success: false,
      message: '搜尋失敗，請稍後再試'
    };
  }
};

// 獲取推薦外傭
export const getFeaturedHelpers = async (limit: number = 10): Promise<ApiResponse<SearchResult[]>> => {
  try {
    const response = await fetch(`${API_BASE_URL}/search/featured?limit=${limit}`, {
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
    console.error('Get featured helpers error:', error);
    return {
      success: false,
      message: '載入推薦外傭失敗'
    };
  }
};

// 獲取搜尋建議
export const getSearchSuggestions = async (query: string): Promise<ApiResponse<string[]>> => {
  try {
    const response = await fetch(`${API_BASE_URL}/search/suggestions?q=${encodeURIComponent(query)}`, {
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
    console.error('Get search suggestions error:', error);
    return {
      success: false,
      message: '載入搜尋建議失敗'
    };
  }
};

// 獲取篩選選項
export const getFilterOptions = async (): Promise<ApiResponse<{
  nationalities: string[];
  skills: string[];
  languages: string[];
}>> => {
  try {
    const response = await fetch(`${API_BASE_URL}/search/filters`, {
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
    console.error('Get filter options error:', error);
    return {
      success: false,
      message: '載入篩選選項失敗'
    };
  }
};