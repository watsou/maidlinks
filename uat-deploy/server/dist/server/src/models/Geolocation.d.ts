export interface IPGeolocationRecord {
    id: string;
    userId?: string;
    ipAddress: string;
    countryCode?: string;
    countryName?: string;
    region?: string;
    city?: string;
    latitude?: number;
    longitude?: number;
    timezone?: string;
    isp?: string;
    accuracyRadius?: number;
    isVpn: boolean;
    isProxy: boolean;
    recordedAt: Date;
}
export interface UserLocationHistory {
    id: string;
    userId: string;
    locationType: 'ip_based' | 'gps' | 'manual' | 'inferred';
    countryCode?: string;
    region?: string;
    city?: string;
    latitude?: number;
    longitude?: number;
    accuracyLevel: 'country' | 'region' | 'city' | 'precise';
    confidenceScore: number;
    accuracyRadius?: number;
    sourceInfo?: Record<string, any>;
    recordedAt: Date;
    isCurrent: boolean;
    changeReason?: string;
    previousLocationId?: string;
    distanceFromPrevious?: number;
    timeFromPrevious?: number;
}
export interface GeofenceZone {
    id: string;
    name: string;
    description?: string;
    zoneType: 'circular' | 'polygon' | 'administrative';
    centerLatitude?: number;
    centerLongitude?: number;
    radiusMeters?: number;
    polygonCoordinates?: Array<{
        latitude: number;
        longitude: number;
    }>;
    administrativeLevel?: 'country' | 'state' | 'city' | 'district';
    administrativeCode?: string;
    isActive: boolean;
    alertOnEntry: boolean;
    alertOnExit: boolean;
    allowedUserTypes?: ('employer' | 'helper')[];
    restrictionLevel: 'warning' | 'block' | 'monitor';
    createdBy?: string;
    createdAt: Date;
    updatedAt: Date;
}
export interface GeofenceAlert {
    id: string;
    userId: string;
    geofenceId: string;
    alertType: 'entry' | 'exit' | 'violation';
    locationId: string;
    alertMessage: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    isResolved: boolean;
    resolvedBy?: string;
    resolvedAt?: Date;
    createdAt: Date;
}
export interface LocationAccuracyAssessment {
    locationId: string;
    assessmentScore: number;
    accuracyFactors: {
        sourceReliability: number;
        dataConsistency: number;
        temporalConsistency: number;
        spatialConsistency: number;
        crossValidation: number;
    };
    recommendations: string[];
    assessedAt: Date;
}
export declare class GeolocationModel {
    /**
     * 記錄 IP 地理定位資訊
     */
    static recordIPGeolocation(locationData: {
        userId?: string;
        ipAddress: string;
        countryCode?: string;
        countryName?: string;
        region?: string;
        city?: string;
        latitude?: number;
        longitude?: number;
        timezone?: string;
        isp?: string;
        accuracyRadius?: number;
        isVpn?: boolean;
        isProxy?: boolean;
    }): Promise<IPGeolocationRecord>;
    /**
     * 獲取用戶的 IP 地理定位歷史
     */
    static getUserIPHistory(userId: string, limit?: number): Promise<IPGeolocationRecord[]>;
    /**
     * 根據 IP 地址獲取最新的地理定位資訊
     */
    static getLatestIPGeolocation(ipAddress: string): Promise<IPGeolocationRecord | null>;
    /**
     * 記錄用戶位置歷史
     */
    static recordUserLocation(locationData: {
        userId: string;
        locationType: UserLocationHistory['locationType'];
        countryCode?: string;
        region?: string;
        city?: string;
        latitude?: number;
        longitude?: number;
        accuracyLevel: UserLocationHistory['accuracyLevel'];
        confidenceScore: number;
        sourceInfo?: Record<string, any>;
        isCurrent?: boolean;
    }): Promise<UserLocationHistory>;
    /**
     * 獲取用戶當前位置
     */
    static getUserCurrentLocation(userId: string): Promise<UserLocationHistory | null>;
    /**
     * 獲取用戶位置歷史
     */
    static getUserLocationHistory(userId: string, limit?: number): Promise<UserLocationHistory[]>;
    /**
     * 根據地理位置搜尋用戶
     */
    static searchUsersByLocation(criteria: {
        countryCode?: string;
        region?: string;
        city?: string;
        radiusKm?: number;
        centerLatitude?: number;
        centerLongitude?: number;
        minConfidenceScore?: number;
        limit?: number;
    }): Promise<UserLocationHistory[]>;
    /**
     * 獲取位置統計
     */
    static getLocationStats(): Promise<{
        totalRecords: number;
        uniqueUsers: number;
        countryCounts: Record<string, number>;
        locationTypes: Record<string, number>;
    }>;
    /**
     * 檢測可疑的位置變更
     */
    static detectSuspiciousLocationChanges(userId: string): Promise<{
        isSuspicious: boolean;
        reasons: string[];
        recentLocations: UserLocationHistory[];
    }>;
    /**
     * 清除用戶的當前位置標記
     */
    private static clearCurrentLocation;
    /**
     * 計算兩點間的距離（公里）
     */
    private static calculateDistance;
    /**
     * 轉換角度為弧度
     */
    private static toRadians;
    /**
     * 映射資料庫行到 IPGeolocationRecord 物件
     */
    private static mapRowToIPGeolocation;
    /**
     * 創建地理圍欄區域
     */
    static createGeofenceZone(zoneData: {
        name: string;
        description?: string;
        zoneType: GeofenceZone['zoneType'];
        centerLatitude?: number;
        centerLongitude?: number;
        radiusMeters?: number;
        polygonCoordinates?: Array<{
            latitude: number;
            longitude: number;
        }>;
        administrativeLevel?: GeofenceZone['administrativeLevel'];
        administrativeCode?: string;
        alertOnEntry?: boolean;
        alertOnExit?: boolean;
        allowedUserTypes?: ('employer' | 'helper')[];
        restrictionLevel?: GeofenceZone['restrictionLevel'];
        createdBy?: string;
    }): Promise<GeofenceZone>;
    /**
     * 檢查用戶是否在地理圍欄內
     */
    static checkGeofenceViolations(userId: string, latitude: number, longitude: number): Promise<GeofenceAlert[]>;
    /**
     * 評估位置準確度
     */
    static assessLocationAccuracy(locationId: string): Promise<LocationAccuracyAssessment>;
    /**
     * 追蹤位置變更歷史
     */
    static trackLocationChange(userId: string, newLocation: UserLocationHistory, changeReason?: string): Promise<UserLocationHistory>;
    /**
     * 獲取位置變更統計
     */
    static getLocationChangeStatistics(userId: string, days?: number): Promise<{
        totalChanges: number;
        averageDistance: number;
        maxDistance: number;
        frequentLocations: Array<{
            location: string;
            count: number;
        }>;
        changeReasons: Record<string, number>;
        suspiciousChanges: number;
    }>;
    /**
     * 私有方法：記錄增強的用戶位置
     */
    private static recordEnhancedUserLocation;
    /**
     * 私有方法：獲取活躍的地理圍欄區域
     */
    private static getActiveGeofenceZones;
    /**
     * 私有方法：檢查位置是否在地理圍欄內
     */
    private static isLocationInsideGeofence;
    /**
     * 私有方法：檢查用戶之前是否在地理圍欄內
     */
    private static wasUserInGeofence;
    /**
     * 私有方法：創建地理圍欄警報
     */
    private static createGeofenceAlert;
    /**
     * 私有方法：獲取警報嚴重程度
     */
    private static getAlertSeverity;
    /**
     * 私有方法：評估來源可靠性
     */
    private static assessSourceReliability;
    /**
     * 私有方法：評估數據一致性
     */
    private static assessDataConsistency;
    /**
     * 私有方法：評估時間一致性
     */
    private static assessTemporalConsistency;
    /**
     * 私有方法：評估空間一致性
     */
    private static assessSpatialConsistency;
    /**
     * 私有方法：評估交叉驗證
     */
    private static assessCrossValidation;
    /**
     * 私有方法：生成準確度建議
     */
    private static generateAccuracyRecommendations;
    /**
     * 私有方法：儲存準確度評估結果
     */
    private static saveAccuracyAssessment;
    /**
     * 私有方法：根據 ID 獲取位置記錄
     */
    private static getLocationById;
    /**
     * 映射資料庫行到 GeofenceZone 物件
     */
    private static mapRowToGeofenceZone;
    /**
     * 映射資料庫行到 GeofenceAlert 物件
     */
    private static mapRowToGeofenceAlert;
    /**
     * 映射資料庫行到 UserLocationHistory 物件
     */
    private static mapRowToUserLocation;
}
export default GeolocationModel;
//# sourceMappingURL=Geolocation.d.ts.map