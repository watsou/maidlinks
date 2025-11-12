import GeolocationModel, { 
  UserLocationHistory, 
  GeofenceZone, 
  GeofenceAlert, 
  LocationAccuracyAssessment 
} from '../models/Geolocation';
import { pool } from '../config/database';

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
  location: { latitude: number; longitude: number };
  timestamp: Date;
  severity: 'low' | 'medium' | 'high' | 'critical';
  actionRequired: boolean;
}

export interface LocationAnalytics {
  userId: string;
  timeRange: { start: Date; end: Date };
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

export class EnhancedGeolocationService {
  /**
   * 處理位置更新並進行全面分析
   */
  async processLocationUpdate(
    userId: string,
    locationData: Partial<UserLocationHistory>,
    changeReason?: string
  ): Promise<{
    location: UserLocationHistory;
    alerts: GeofenceAlert[];
    accuracyAssessment: LocationAccuracyAssessment;
    changeEvent: LocationChangeEvent;
  }> {
    // 1. 記錄位置變更
    const newLocation = await GeolocationModel.trackLocationChange(
      userId,
      locationData as UserLocationHistory,
      changeReason
    );

    // 2. 檢查地理圍欄違規
    const alerts: GeofenceAlert[] = [];
    if (newLocation.latitude && newLocation.longitude) {
      const geofenceAlerts = await GeolocationModel.checkGeofenceViolations(
        userId,
        newLocation.latitude,
        newLocation.longitude
      );
      alerts.push(...geofenceAlerts);
    }

    // 3. 評估位置準確度
    const accuracyAssessment = await GeolocationModel.assessLocationAccuracy(newLocation.id);

    // 4. 分析位置變更事件
    const changeEvent = await this.analyzeLocationChange(userId, newLocation);

    // 5. 如果是高風險變更，觸發額外檢查
    if (changeEvent.riskLevel === 'high' || changeEvent.riskLevel === 'critical') {
      await this.handleHighRiskLocationChange(changeEvent);
    }

    return {
      location: newLocation,
      alerts,
      accuracyAssessment,
      changeEvent
    };
  }

  /**
   * 創建自定義地理圍欄
   */
  async createCustomGeofence(
    name: string,
    centerLat: number,
    centerLng: number,
    radiusMeters: number,
    options: {
      description?: string;
      alertOnEntry?: boolean;
      alertOnExit?: boolean;
      restrictionLevel?: 'warning' | 'block' | 'monitor';
      allowedUserTypes?: ('employer' | 'helper')[];
      createdBy?: string;
    } = {}
  ): Promise<GeofenceZone> {
    return await GeolocationModel.createGeofenceZone({
      name,
      description: options.description,
      zoneType: 'circular',
      centerLatitude: centerLat,
      centerLongitude: centerLng,
      radiusMeters,
      alertOnEntry: options.alertOnEntry || false,
      alertOnExit: options.alertOnExit || false,
      restrictionLevel: options.restrictionLevel || 'monitor',
      allowedUserTypes: options.allowedUserTypes,
      createdBy: options.createdBy
    });
  }

  /**
   * 獲取用戶位置分析報告
   */
  async getUserLocationAnalytics(
    userId: string,
    timeRange: { start: Date; end: Date }
  ): Promise<LocationAnalytics> {
    const locations = await this.getUserLocationHistory(userId, timeRange);
    
    if (locations.length === 0) {
      return this.createEmptyAnalytics(userId, timeRange);
    }

    const uniqueCountries = new Set(locations.map(l => l.countryCode).filter(Boolean)).size;
    const uniqueCities = new Set(locations.map(l => l.city).filter(Boolean)).size;
    
    const accuracyScores = await this.getLocationAccuracyScores(locations.map(l => l.id));
    const averageAccuracy = accuracyScores.reduce((sum, score) => sum + score, 0) / accuracyScores.length;

    const movementPatterns = this.calculateMovementPatterns(locations);
    const riskAssessment = await this.assessLocationRisk(userId, locations);

    return {
      userId,
      timeRange,
      totalLocations: locations.length,
      uniqueCountries,
      uniqueCities,
      averageAccuracy,
      movementPatterns,
      riskAssessment
    };
  }

  /**
   * 檢測異常位置模式
   */
  async detectAnomalousLocationPatterns(userId: string): Promise<{
    hasAnomalies: boolean;
    anomalies: Array<{
      type: 'rapid_movement' | 'impossible_speed' | 'location_jump' | 'suspicious_pattern';
      description: string;
      severity: 'low' | 'medium' | 'high' | 'critical';
      locations: UserLocationHistory[];
      timestamp: Date;
    }>;
    recommendations: string[];
  }> {
    const recentLocations = await GeolocationModel.getUserLocationHistory(userId, 20);
    const anomalies: any[] = [];

    // 檢測不可能的移動速度
    for (let i = 1; i < recentLocations.length; i++) {
      const current = recentLocations[i-1];
      const previous = recentLocations[i];

      if (current.latitude && current.longitude && previous.latitude && previous.longitude) {
        const distance = this.calculateDistance(
          current.latitude, current.longitude,
          previous.latitude, previous.longitude
        );
        
        const timeDiff = (current.recordedAt.getTime() - previous.recordedAt.getTime()) / (1000 * 60 * 60);
        const speed = distance / timeDiff;

        if (speed > 1000) { // 超過 1000 km/h
          anomalies.push({
            type: 'impossible_speed',
            description: `檢測到不可能的移動速度: ${speed.toFixed(2)} km/h`,
            severity: 'critical',
            locations: [previous, current],
            timestamp: current.recordedAt
          });
        } else if (speed > 500) { // 超過 500 km/h
          anomalies.push({
            type: 'rapid_movement',
            description: `檢測到異常快速移動: ${speed.toFixed(2)} km/h`,
            severity: 'high',
            locations: [previous, current],
            timestamp: current.recordedAt
          });
        }
      }
    }

    // 檢測位置跳躍
    const locationJumps = this.detectLocationJumps(recentLocations);
    anomalies.push(...locationJumps);

    // 檢測可疑模式
    const suspiciousPatterns = await this.detectSuspiciousPatterns(userId, recentLocations);
    anomalies.push(...suspiciousPatterns);

    const recommendations = this.generateAnomalyRecommendations(anomalies);

    return {
      hasAnomalies: anomalies.length > 0,
      anomalies,
      recommendations
    };
  }

  /**
   * 獲取地理圍欄狀態報告
   */
  async getGeofenceStatusReport(): Promise<{
    totalZones: number;
    activeZones: number;
    totalAlerts: number;
    unresolvedAlerts: number;
    alertsByType: Record<string, number>;
    alertsBySeverity: Record<string, number>;
    recentAlerts: GeofenceAlert[];
  }> {
    const query = `
      SELECT 
        (SELECT COUNT(*) FROM geofence_zones) as total_zones,
        (SELECT COUNT(*) FROM geofence_zones WHERE is_active = true) as active_zones,
        (SELECT COUNT(*) FROM geofence_alerts) as total_alerts,
        (SELECT COUNT(*) FROM geofence_alerts WHERE is_resolved = false) as unresolved_alerts
    `;

    const result = await pool.query(query);
    const stats = result.rows[0];

    // 獲取警報類型統計
    const alertTypeQuery = `
      SELECT alert_type, COUNT(*) as count 
      FROM geofence_alerts 
      GROUP BY alert_type
    `;
    const alertTypeResult = await pool.query(alertTypeQuery);
    const alertsByType: Record<string, number> = {};
    alertTypeResult.rows.forEach(row => {
      alertsByType[row.alert_type] = parseInt(row.count);
    });

    // 獲取警報嚴重程度統計
    const alertSeverityQuery = `
      SELECT severity, COUNT(*) as count 
      FROM geofence_alerts 
      GROUP BY severity
    `;
    const alertSeverityResult = await pool.query(alertSeverityQuery);
    const alertsBySeverity: Record<string, number> = {};
    alertSeverityResult.rows.forEach(row => {
      alertsBySeverity[row.severity] = parseInt(row.count);
    });

    // 獲取最近的警報（模擬數據）
    const recentAlerts: GeofenceAlert[] = [];

    return {
      totalZones: parseInt(stats.total_zones),
      activeZones: parseInt(stats.active_zones),
      totalAlerts: parseInt(stats.total_alerts),
      unresolvedAlerts: parseInt(stats.unresolved_alerts),
      alertsByType,
      alertsBySeverity,
      recentAlerts
    };
  }

  /**
   * 私有方法：分析位置變更事件
   */
  private async analyzeLocationChange(
    userId: string, 
    newLocation: UserLocationHistory
  ): Promise<LocationChangeEvent> {
    const oldLocationResult = newLocation.previousLocationId 
      ? await this.getLocationById(newLocation.previousLocationId)
      : null;
    const oldLocation: UserLocationHistory | undefined = oldLocationResult || undefined;

    const isSignificantChange = this.isSignificantLocationChange(oldLocation, newLocation);
    const riskLevel = this.assessLocationChangeRisk(oldLocation, newLocation);

    return {
      userId,
      oldLocation,
      newLocation,
      changeReason: newLocation.changeReason || 'unknown',
      isSignificantChange,
      riskLevel
    };
  }

  /**
   * 私有方法：處理高風險位置變更
   */
  private async handleHighRiskLocationChange(changeEvent: LocationChangeEvent): Promise<void> {
    // 記錄高風險事件
    console.log(`高風險位置變更檢測到:`, {
      userId: changeEvent.userId,
      riskLevel: changeEvent.riskLevel,
      changeReason: changeEvent.changeReason
    });

    // 這裡可以實現額外的安全檢查，例如：
    // - 發送警報給管理員
    // - 暫時限制用戶某些功能
    // - 要求額外驗證
  }

  /**
   * 私有方法：判斷是否為顯著位置變更
   */
  private isSignificantLocationChange(
    oldLocation?: UserLocationHistory, 
    newLocation?: UserLocationHistory
  ): boolean {
    if (!oldLocation || !newLocation) return true;

    // 國家變更
    if (oldLocation.countryCode !== newLocation.countryCode) return true;

    // 城市變更
    if (oldLocation.city !== newLocation.city) return true;

    // 距離變更超過 10 公里
    if (oldLocation.latitude && oldLocation.longitude && 
        newLocation.latitude && newLocation.longitude) {
      const distance = this.calculateDistance(
        oldLocation.latitude, oldLocation.longitude,
        newLocation.latitude, newLocation.longitude
      );
      return distance > 10;
    }

    return false;
  }

  /**
   * 私有方法：評估位置變更風險
   */
  private assessLocationChangeRisk(
    oldLocation?: UserLocationHistory, 
    newLocation?: UserLocationHistory
  ): 'low' | 'medium' | 'high' | 'critical' {
    if (!oldLocation || !newLocation) return 'low';

    let riskScore = 0;

    // 時間因素
    const timeDiff = newLocation.timeFromPrevious || 0;
    if (timeDiff < 60) riskScore += 2; // 1小時內
    if (timeDiff < 10) riskScore += 3; // 10分鐘內

    // 距離因素
    const distance = newLocation.distanceFromPrevious || 0;
    if (distance > 100) riskScore += 2; // 超過100公里
    if (distance > 500) riskScore += 3; // 超過500公里
    if (distance > 1000) riskScore += 5; // 超過1000公里

    // 國家變更
    if (oldLocation.countryCode !== newLocation.countryCode) {
      riskScore += 3;
    }

    // 準確度因素
    if (newLocation.confidenceScore < 0.5) riskScore += 2;

    // 來源可靠性
    if (newLocation.locationType === 'inferred') riskScore += 2;
    if (newLocation.locationType === 'ip_based') riskScore += 1;

    if (riskScore >= 8) return 'critical';
    if (riskScore >= 5) return 'high';
    if (riskScore >= 3) return 'medium';
    return 'low';
  }

  /**
   * 私有方法：獲取用戶位置歷史
   */
  private async getUserLocationHistory(
    userId: string, 
    timeRange: { start: Date; end: Date }
  ): Promise<UserLocationHistory[]> {
    const query = `
      SELECT * FROM user_location_history 
      WHERE user_id = $1 
      AND recorded_at BETWEEN $2 AND $3
      ORDER BY recorded_at DESC
    `;
    
    const result = await pool.query(query, [userId, timeRange.start, timeRange.end]);
    return result.rows.map(row => this.mapRowToUserLocation(row));
  }

  /**
   * 私有方法：創建空的分析報告
   */
  private createEmptyAnalytics(userId: string, timeRange: { start: Date; end: Date }): LocationAnalytics {
    return {
      userId,
      timeRange,
      totalLocations: 0,
      uniqueCountries: 0,
      uniqueCities: 0,
      averageAccuracy: 0,
      movementPatterns: {
        totalDistance: 0,
        averageSpeed: 0,
        maxSpeed: 0,
        stationaryTime: 0
      },
      riskAssessment: {
        overallRisk: 'low',
        riskFactors: [],
        recommendations: ['需要更多位置數據來進行分析']
      }
    };
  }

  /**
   * 私有方法：獲取位置準確度分數
   */
  private async getLocationAccuracyScores(locationIds: string[]): Promise<number[]> {
    if (locationIds.length === 0) return [];

    const query = `
      SELECT assessment_score 
      FROM location_accuracy_assessments 
      WHERE location_id = ANY($1)
    `;
    
    const result = await pool.query(query, [locationIds]);
    return result.rows.map(row => parseFloat(row.assessment_score));
  }

  /**
   * 私有方法：計算移動模式
   */
  private calculateMovementPatterns(locations: UserLocationHistory[]): LocationAnalytics['movementPatterns'] {
    if (locations.length < 2) {
      return {
        totalDistance: 0,
        averageSpeed: 0,
        maxSpeed: 0,
        stationaryTime: 0
      };
    }

    let totalDistance = 0;
    let maxSpeed = 0;
    const speeds: number[] = [];

    for (let i = 1; i < locations.length; i++) {
      const current = locations[i-1];
      const previous = locations[i];

      if (current.latitude && current.longitude && previous.latitude && previous.longitude) {
        const distance = this.calculateDistance(
          current.latitude, current.longitude,
          previous.latitude, previous.longitude
        );
        
        totalDistance += distance;

        const timeDiff = (current.recordedAt.getTime() - previous.recordedAt.getTime()) / (1000 * 60 * 60);
        if (timeDiff > 0) {
          const speed = distance / timeDiff;
          speeds.push(speed);
          maxSpeed = Math.max(maxSpeed, speed);
        }
      }
    }

    const averageSpeed = speeds.length > 0 ? speeds.reduce((sum, speed) => sum + speed, 0) / speeds.length : 0;
    const stationaryTime = this.calculateStationaryTime(locations);

    return {
      totalDistance,
      averageSpeed,
      maxSpeed,
      stationaryTime
    };
  }

  /**
   * 私有方法：評估位置風險
   */
  private async assessLocationRisk(
    userId: string, 
    locations: UserLocationHistory[]
  ): Promise<LocationAnalytics['riskAssessment']> {
    const riskFactors: string[] = [];
    let riskScore = 0;

    // 檢查快速移動
    const rapidMovements = locations.filter(l => (l.distanceFromPrevious || 0) > 500 && (l.timeFromPrevious || 0) < 60);
    if (rapidMovements.length > 0) {
      riskFactors.push(`檢測到 ${rapidMovements.length} 次快速移動`);
      riskScore += rapidMovements.length * 2;
    }

    // 檢查低準確度位置
    const lowAccuracyCount = locations.filter(l => l.confidenceScore < 0.5).length;
    if (lowAccuracyCount > locations.length * 0.3) {
      riskFactors.push('位置準確度普遍較低');
      riskScore += 3;
    }

    // 檢查頻繁的國家變更
    const countries = new Set(locations.map(l => l.countryCode).filter(Boolean));
    if (countries.size > 3) {
      riskFactors.push(`涉及 ${countries.size} 個國家/地區`);
      riskScore += countries.size;
    }

    const overallRisk: LocationAnalytics['riskAssessment']['overallRisk'] = 
      riskScore >= 10 ? 'critical' :
      riskScore >= 6 ? 'high' :
      riskScore >= 3 ? 'medium' : 'low';

    const recommendations = this.generateRiskRecommendations(riskFactors, overallRisk);

    return {
      overallRisk,
      riskFactors,
      recommendations
    };
  }

  /**
   * 私有方法：計算靜止時間
   */
  private calculateStationaryTime(locations: UserLocationHistory[]): number {
    // 簡化實現：計算移動距離小於1公里的時間
    let stationaryTime = 0;
    
    for (let i = 1; i < locations.length; i++) {
      const distance = locations[i-1].distanceFromPrevious || 0;
      const timeDiff = locations[i-1].timeFromPrevious || 0;
      
      if (distance < 1) { // 移動距離小於1公里
        stationaryTime += timeDiff;
      }
    }
    
    return stationaryTime;
  }

  /**
   * 私有方法：檢測位置跳躍
   */
  private detectLocationJumps(locations: UserLocationHistory[]): any[] {
    const jumps: any[] = [];
    
    for (let i = 1; i < locations.length; i++) {
      const current = locations[i-1];
      const previous = locations[i];
      
      const distance = current.distanceFromPrevious || 0;
      const timeDiff = current.timeFromPrevious || 0;
      
      // 檢測位置跳躍（短時間內大距離移動且沒有合理解釋）
      if (distance > 200 && timeDiff < 30 && !current.changeReason) {
        jumps.push({
          type: 'location_jump',
          description: `檢測到位置跳躍: ${distance.toFixed(2)}公里 在 ${timeDiff}分鐘內`,
          severity: 'high',
          locations: [previous, current],
          timestamp: current.recordedAt
        });
      }
    }
    
    return jumps;
  }

  /**
   * 私有方法：檢測可疑模式
   */
  private async detectSuspiciousPatterns(userId: string, locations: UserLocationHistory[]): Promise<any[]> {
    const patterns: any[] = [];
    
    // 檢測重複的異常模式
    const suspiciousChanges = await GeolocationModel.detectSuspiciousLocationChanges(userId);
    
    if (suspiciousChanges.isSuspicious) {
      patterns.push({
        type: 'suspicious_pattern',
        description: `檢測到可疑位置模式: ${suspiciousChanges.reasons.join(', ')}`,
        severity: 'medium',
        locations: suspiciousChanges.recentLocations,
        timestamp: new Date()
      });
    }
    
    return patterns;
  }

  /**
   * 私有方法：生成異常建議
   */
  private generateAnomalyRecommendations(anomalies: any[]): string[] {
    const recommendations: string[] = [];
    
    if (anomalies.some(a => a.type === 'impossible_speed')) {
      recommendations.push('建議驗證位置數據的準確性');
      recommendations.push('檢查是否存在系統時鐘同步問題');
    }
    
    if (anomalies.some(a => a.type === 'location_jump')) {
      recommendations.push('建議要求用戶提供位置變更說明');
    }
    
    if (anomalies.some(a => a.severity === 'critical')) {
      recommendations.push('建議立即進行人工審核');
      recommendations.push('考慮暫時限制相關功能');
    }
    
    return recommendations;
  }

  /**
   * 私有方法：生成風險建議
   */
  private generateRiskRecommendations(riskFactors: string[], overallRisk: string): string[] {
    const recommendations: string[] = [];
    
    if (overallRisk === 'critical' || overallRisk === 'high') {
      recommendations.push('建議進行額外的身份驗證');
      recommendations.push('考慮要求提供位置變更證明');
    }
    
    if (riskFactors.some(f => f.includes('準確度'))) {
      recommendations.push('建議使用更可靠的定位方法');
    }
    
    if (riskFactors.some(f => f.includes('快速移動'))) {
      recommendations.push('建議核實移動的合理性');
    }
    
    return recommendations;
  }

  /**
   * 私有方法：計算兩點間距離
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // 地球半徑（公里）
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  /**
   * 私有方法：轉換角度為弧度
   */
  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  /**
   * 私有方法：根據 ID 獲取位置
   */
  private async getLocationById(locationId: string): Promise<UserLocationHistory | null> {
    const query = 'SELECT * FROM user_location_history WHERE id = $1';
    const result = await pool.query(query, [locationId]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return this.mapRowToUserLocation(result.rows[0]);
  }

  /**
   * 私有方法：映射資料庫行到 UserLocationHistory 物件
   */
  private mapRowToUserLocation(row: any): UserLocationHistory {
    return {
      id: row.id,
      userId: row.user_id,
      locationType: row.location_type,
      countryCode: row.country_code,
      region: row.region,
      city: row.city,
      latitude: row.latitude ? parseFloat(row.latitude) : undefined,
      longitude: row.longitude ? parseFloat(row.longitude) : undefined,
      accuracyLevel: row.accuracy_level,
      confidenceScore: parseFloat(row.confidence_score),
      accuracyRadius: row.accuracy_radius,
      sourceInfo: typeof row.source_info === 'string' ? JSON.parse(row.source_info) : row.source_info,
      recordedAt: new Date(row.recorded_at),
      isCurrent: row.is_current,
      changeReason: row.change_reason,
      previousLocationId: row.previous_location_id,
      distanceFromPrevious: row.distance_from_previous,
      timeFromPrevious: row.time_from_previous
    };
  }
}

export const enhancedGeolocationService = new EnhancedGeolocationService();