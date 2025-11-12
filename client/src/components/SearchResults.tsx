import React from 'react';
import { SearchResult } from '../types';
import HelperCard from './HelperCard';
import Pagination from './Pagination';

interface SearchResultsProps {
  results: SearchResult[];
  loading: boolean;
  totalResults: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  hasSearched: boolean;
}

const SearchResults: React.FC<SearchResultsProps> = ({
  results,
  loading,
  totalResults,
  currentPage,
  onPageChange,
  hasSearched
}) => {
  const resultsPerPage = 20;
  const totalPages = Math.ceil(totalResults / resultsPerPage);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="h-6 bg-gray-200 rounded w-32 animate-pulse"></div>
          <div className="h-6 bg-gray-200 rounded w-24 animate-pulse"></div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[...Array(6)].map((_, index) => (
            <div key={index} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex space-x-4">
                <div className="w-16 h-16 bg-gray-200 rounded-full animate-pulse"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4 animate-pulse"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2 animate-pulse"></div>
                  <div className="h-3 bg-gray-200 rounded w-2/3 animate-pulse"></div>
                </div>
              </div>
              <div className="mt-4 space-y-2">
                <div className="h-3 bg-gray-200 rounded animate-pulse"></div>
                <div className="h-3 bg-gray-200 rounded w-5/6 animate-pulse"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!hasSearched) {
    return (
      <div className="text-center py-12">
        <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
          <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">開始搜尋外傭</h3>
        <p className="text-gray-600">使用左側的篩選條件來尋找符合需求的外傭</p>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
          <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 15c-2.34 0-4.29-1.009-5.824-2.562M15 9.75a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">沒有找到符合條件的外傭</h3>
        <p className="text-gray-600 mb-4">
          請嘗試調整篩選條件或擴大搜尋範圍
        </p>
        <div className="space-y-2 text-sm text-gray-500">
          <p>建議：</p>
          <ul className="list-disc list-inside space-y-1">
            <li>放寬年齡範圍</li>
            <li>減少技能要求</li>
            <li>降低回覆率門檻</li>
            <li>選擇更多國籍選項</li>
          </ul>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 搜尋結果統計 */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-600">
          找到 <span className="font-medium text-gray-900">{totalResults}</span> 位外傭
          {totalPages > 1 && (
            <>
              ，第 <span className="font-medium text-gray-900">{currentPage}</span> 頁
              （共 <span className="font-medium text-gray-900">{totalPages}</span> 頁）
            </>
          )}
        </div>
        
        {/* 排序選項 */}
        <div className="flex items-center space-x-2">
          <label className="text-sm text-gray-600">排序：</label>
          <select className="text-sm border border-gray-300 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent">
            <option value="relevance">相關性</option>
            <option value="experience">工作經驗</option>
            <option value="replyRate">回覆率</option>
            <option value="recent">最近更新</option>
          </select>
        </div>
      </div>

      {/* 搜尋結果列表 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {results.map((result) => (
          <HelperCard
            key={result.helper.userId}
            helper={result.helper}
            matchScore={result.matchScore}
            showMatchScore={hasSearched}
          />
        ))}
      </div>

      {/* 分頁 */}
      {totalPages > 1 && (
        <div className="flex justify-center mt-8">
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={onPageChange}
          />
        </div>
      )}
    </div>
  );
};

export default SearchResults;