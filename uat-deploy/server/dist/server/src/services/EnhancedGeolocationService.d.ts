import { UserLocationHistory, GeofenceZone, GeofenceAlert, LocationAccuracyAssessment } from '../models/Geolocation';
export interface LocationChangeEvent {
    userId: string;
    oldLocation?: UserLocationHistory;
    newLocation: UserLocationHistory;
    changeReason: string;
    isSignificantChange: boolean;
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
}
export interface GeofenceViolation {
    userId: string;
    geofenceId: string;
    violationType: 'entry' | 'exit' | 'unauthorized_presence';
    location: {
        latitude: number;
        longitude: number;
    };
    timestamp: Date;
    severity: 'low' | 'medium' | 'high' | 'critical';
    actionRequired: boolean;
}
export interface LocationAnalytics {
    userId: string;
    timeRange: {
        start: Date;
        end: Date;
    };
    totalLocations: number;
    uniqueCountries: number;
    uniqueCities: number;
    averageAccuracy: number;
    movementPatterns: {
        totalDistance: number;
        averageSpeed: number;
        maxSpeed: number;
        stationaryTime: number;
    };
    riskAssessment: {
        overallRisk: 'low' | 'medium' | 'high' | 'critical';
        riskFactors: string[];
        recommendations: string[];
    };
}
export declare class EnhancedGeolocationService {
    /**
     * 處理位置更新並進行全面分析
     */
    processLocationUpdate(userId: string, locationData: Partial<UserLocationHistory>, changeReason?: string): Promise<{
        location: UserLocationHistory;
        alerts: GeofenceAlert[];
        accuracyAssessment: LocationAccuracyAssessment;
        changeEvent: LocationChangeEvent;
    }>;
    /**
     * 創建自定義地理圍欄
     */
    createCustomGeofence(name: string, centerLat: number, centerLng: number, radiusMeters: number, options?: {
        description?: string;
        alertOnEntry?: boolean;
        alertOnExit?: boolean;
        restrictionLevel?: 'warning' | 'block' | 'monitor';
        allowedUserTypes?: ('employer' | 'helper')[];
        createdBy?: string;
    }): Promise<GeofenceZone>;
    /**
     * 獲取用戶位置分析報告
     */
    getUserLocationAnalytics(userId: string, timeRange: {
        start: Date;
        end: Date;
    }): Promise<LocationAnalytics>;
    /**
     * 檢測異常位置模式
     */
    detectAnomalousLocationPatterns(userId: string): Promise<{
        hasAnomalies: boolean;
        anomalies: Array<{
            type: 'rapid_movement' | 'impossible_speed' | 'location_jump' | 'suspicious_pattern';
            description: string;
            severity: 'low' | 'medium' | 'high' | 'critical';
            locations: UserLocationHistory[];
            timestamp: Date;
        }>;
        recommendations: string[];
    }>;
    /**
     * 獲取地理圍欄狀態報告
     */
    getGeofenceStatusReport(): Promise<{
        totalZones: number;
        activeZones: number;
        totalAlerts: number;
        unresolvedAlerts: number;
        alertsByType: Record<string, number>;
        alertsBySeverity: Record<string, number>;
        recentAlerts: GeofenceAlert[];
    }>;
    /**
     * 私有方法：分析位置變更事件
     */
    private analyzeLocationChange;
    /**
     * 私有方法：處理高風險位置變更
     */
    private handleHighRiskLocationChange;
    /**
     * 私有方法：判斷是否為顯著位置變更
     */
    private isSignificantLocationChange;
    /**
     * 私有方法：評估位置變更風險
     */
    private assessLocationChangeRisk;
    /**
     * 私有方法：獲取用戶位置歷史
     */
    private getUserLocationHistory;
    /**
     * 私有方法：創建空的分析報告
     */
    private createEmptyAnalytics;
    /**
     * 私有方法：獲取位置準確度分數
     */
    private getLocationAccuracyScores;
    /**
     * 私有方法：計算移動模式
     */
    private calculateMovementPatterns;
    /**
     * 私有方法：評估位置風險
     */
    private assessLocationRisk;
    /**
     * 私有方法：計算靜止時間
     */
    private calculateStationaryTime;
    /**
     * 私有方法：檢測位置跳躍
     */
    private detectLocationJumps;
    /**
     * 私有方法：檢測可疑模式
     */
    private detectSuspiciousPatterns;
    /**
     * 私有方法：生成異常建議
     */
    private generateAnomalyRecommendations;
    /**
     * 私有方法：生成風險建議
     */
    private generateRiskRecommendations;
    /**
     * 私有方法：計算兩點間距離
     */
    private calculateDistance;
    /**
     * 私有方法：轉換角度為弧度
     */
    private toRadians;
    /**
     * 私有方法：根據 ID 獲取位置
     */
    private getLocationById;
    /**
     * 私有方法：映射資料庫行到 UserLocationHistory 物件
     */
    private mapRowToUserLocation;
}
export declare const enhancedGeolocationService: EnhancedGeolocationService;
//# sourceMappingURL=EnhancedGeolocationService.d.ts.map