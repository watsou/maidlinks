import { HelperProfile, SearchCriteria, SearchResult } from '@shared/types';
export declare class SearchService {
    static searchHelpers(criteria: SearchCriteria & {
        page?: number;
        limit?: number;
        sortBy?: string;
    }): Promise<{
        results: SearchResult[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    }>;
    static calculateMatchScore(criteria: SearchCriteria, helper: HelperProfile): number;
    private static calculateVerificationBonus;
    private static sortResults;
    static getFeaturedHelpers(limit?: number): Promise<SearchResult[]>;
    private static calculateFeaturedScore;
    static getSearchSuggestions(query: string): Promise<string[]>;
    static getFilterOptions(): Promise<{
        nationalities: string[];
        skills: string[];
        languages: string[];
    }>;
}
//# sourceMappingURL=SearchService.d.ts.map