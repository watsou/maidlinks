import React, { useState, useEffect } from 'react';
import { SearchCriteria, SearchResult, HelperProfile } from '../types';
import SearchFilters from '../components/SearchFilters';
import SearchResults from '../components/SearchResults';
import { searchHelpers } from '../services/searchService';

const SearchPage: React.FC = () => {
  const [searchCriteria, setSearchCriteria] = useState<SearchCriteria>({});
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalResults, setTotalResults] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = async (criteria: SearchCriteria, page: number = 1) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await searchHelpers({
        ...criteria,
        page,
        limit: 20
      });
      
      if (response.success && response.data) {
        setSearchResults(response.data.results);
        setTotalResults(response.data.total);
        setCurrentPage(page);
        setHasSearched(true);
      } else {
        setError(response.message || '搜尋失敗');
      }
    } catch (err) {
      setError('搜尋時發生錯誤，請稍後再試');
      console.error('Search error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (newCriteria: SearchCriteria) => {
    setSearchCriteria(newCriteria);
    handleSearch(newCriteria, 1);
  };

  const handlePageChange = (page: number) => {
    handleSearch(searchCriteria, page);
  };

  const handleClearFilters = () => {
    const emptyCriteria: SearchCriteria = {};
    setSearchCriteria(emptyCriteria);
    setSearchResults([]);
    setHasSearched(false);
    setTotalResults(0);
    setCurrentPage(1);
  };

  // 載入推薦外傭
  useEffect(() => {
    const loadFeaturedHelpers = async () => {
      if (!hasSearched) {
        setLoading(true);
        try {
          const response = await searchHelpers({ limit: 10 });
          if (response.success && response.data) {
            setSearchResults(response.data.results);
            setTotalResults(response.data.total);
          }
        } catch (err) {
          console.error('Failed to load featured helpers:', err);
        } finally {
          setLoading(false);
        }
      }
    };

    loadFeaturedHelpers();
  }, [hasSearched]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 頁面標題 */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 font-zh">
            尋找外傭
          </h1>
          <p className="mt-2 text-gray-600">
            使用篩選條件找到最適合的外傭人選
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* 搜尋篩選器 */}
          <div className="lg:w-1/4">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 sticky top-8">
              <SearchFilters
                criteria={searchCriteria}
                onFilterChange={handleFilterChange}
                onClearFilters={handleClearFilters}
                loading={loading}
              />
            </div>
          </div>

          {/* 搜尋結果 */}
          <div className="lg:w-3/4">
            {error && (
              <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-red-800">{error}</p>
                  </div>
                </div>
              </div>
            )}

            <SearchResults
              results={searchResults}
              loading={loading}
              totalResults={totalResults}
              currentPage={currentPage}
              onPageChange={handlePageChange}
              hasSearched={hasSearched}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default SearchPage;