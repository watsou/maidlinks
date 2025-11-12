"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GeolocationModel = void 0;
const database_1 = require("../config/database");
const validation_1 = require("../utils/validation");
class GeolocationModel {
    /**
     * 記錄 IP 地理定位資訊
     */
    static async recordIPGeolocation(locationData) {
        if (!locationData.ipAddress) {
            throw new validation_1.ValidationError('驗證失敗', [
                { field: 'ipAddress', message: 'IP 地址不能為空' }
            ]);
        }
        const query = `
      INSERT INTO ip_geolocation_records (
        user_id, ip_address, country_code, country_name, region, city,
        latitude, longitude, timezone, isp, accuracy_radius, is_vpn, is_proxy
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *
    `;
        const values = [
            locationData.userId || null,
            locationData.ipAddress,
            locationData.countryCode || null,
            locationData.countryName || null,
            locationData.region || null,
            locationData.city || null,
            locationData.latitude || null,
            locationData.longitude || null,
            locationData.timezone || null,
            locationData.isp || null,
            locationData.accuracyRadius || null,
            locationData.isVpn || false,
            locationData.isProxy || false
        ];
        const result = await database_1.db.query(query, values);
        return this.mapRowToIPGeolocation(result.rows[0]);
    }
    /**
     * 獲取用戶的 IP 地理定位歷史
     */
    static async getUserIPHistory(userId, limit = 50) {
        const query = `
      SELECT * FROM ip_geolocation_records 
      WHERE user_id = $1 
      ORDER BY recorded_at DESC 
      LIMIT $2
    `;
        const result = await database_1.db.query(query, [userId, limit]);
        return result.rows.map(row => this.mapRowToIPGeolocation(row));
    }
    /**
     * 根據 IP 地址獲取最新的地理定位資訊
     */
    static async getLatestIPGeolocation(ipAddress) {
        const query = `
      SELECT * FROM ip_geolocation_records 
      WHERE ip_address = $1 
      ORDER BY recorded_at DESC 
      LIMIT 1
    `;
        const result = await database_1.db.query(query, [ipAddress]);
        if (result.rows.length === 0) {
            return null;
        }
        return this.mapRowToIPGeolocation(result.rows[0]);
    }
    /**
     * 記錄用戶位置歷史
     */
    static async recordUserLocation(locationData) {
        if (!locationData.userId) {
            throw new validation_1.ValidationError('驗證失敗', [
                { field: 'userId', message: '用戶 ID 不能為空' }
            ]);
        }
        // 如果這是當前位置，先將其他位置設為非當前
        if (locationData.isCurrent) {
            await this.clearCurrentLocation(locationData.userId);
        }
        const query = `
      INSERT INTO user_location_history (
        user_id, location_type, country_code, region, city,
        latitude, longitude, accuracy_level, confidence_score,
        source_info, is_current
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *
    `;
        const values = [
            locationData.userId,
            locationData.locationType,
            locationData.countryCode || null,
            locationData.region || null,
            locationData.city || null,
            locationData.latitude || null,
            locationData.longitude || null,
            locationData.accuracyLevel,
            locationData.confidenceScore,
            JSON.stringify(locationData.sourceInfo || {}),
            locationData.isCurrent || false
        ];
        const result = await database_1.db.query(query, values);
        return this.mapRowToUserLocation(result.rows[0]);
    }
    /**
     * 獲取用戶當前位置
     */
    static async getUserCurrentLocation(userId) {
        const query = `
      SELECT * FROM user_location_history 
      WHERE user_id = $1 AND is_current = true 
      ORDER BY recorded_at DESC 
      LIMIT 1
    `;
        const result = await database_1.db.query(query, [userId]);
        if (result.rows.length === 0) {
            return null;
        }
        return this.mapRowToUserLocation(result.rows[0]);
    }
    /**
     * 獲取用戶位置歷史
     */
    static async getUserLocationHistory(userId, limit = 50) {
        const query = `
      SELECT * FROM user_location_history 
      WHERE user_id = $1 
      ORDER BY recorded_at DESC 
      LIMIT $2
    `;
        const result = await database_1.db.query(query, [userId, limit]);
        return result.rows.map(row => this.mapRowToUserLocation(row));
    }
    /**
     * 根據地理位置搜尋用戶
     */
    static async searchUsersByLocation(criteria) {
        let query = `
      SELECT ulh.*, u.user_type, u.phone_number
      FROM user_location_history ulh
      JOIN users u ON ulh.user_id = u.id
      WHERE ulh.is_current = true
    `;
        const values = [];
        let paramIndex = 1;
        if (criteria.countryCode) {
            query += ` AND ulh.country_code = $${paramIndex++}`;
            values.push(criteria.countryCode);
        }
        if (criteria.region) {
            query += ` AND ulh.region ILIKE $${paramIndex++}`;
            values.push(`%${criteria.region}%`);
        }
        if (criteria.city) {
            query += ` AND ulh.city ILIKE $${paramIndex++}`;
            values.push(`%${criteria.city}%`);
        }
        if (criteria.minConfidenceScore !== undefined) {
            query += ` AND ulh.confidence_score >= $${paramIndex++}`;
            values.push(criteria.minConfidenceScore);
        }
        // 如果提供了中心點和半徑，使用地理距離搜尋
        if (criteria.centerLatitude && criteria.centerLongitude && criteria.radiusKm) {
            query += ` AND ST_DWithin(
        ST_GeogFromText('POINT(' || ulh.longitude || ' ' || ulh.latitude || ')'),
        ST_GeogFromText('POINT($${paramIndex++} $${paramIndex++})'),
        $${paramIndex++}
      )`;
            values.push(criteria.centerLongitude, criteria.centerLatitude, criteria.radiusKm * 1000); // 轉換為公尺
        }
        query += ` ORDER BY ulh.confidence_score DESC, ulh.recorded_at DESC`;
        if (criteria.limit) {
            query += ` LIMIT $${paramIndex++}`;
            values.push(criteria.limit);
        }
        const result = await database_1.db.query(query, values);
        return result.rows.map(row => this.mapRowToUserLocation(row));
    }
    /**
     * 獲取位置統計
     */
    static async getLocationStats() {
        const query = `
      SELECT 
        COUNT(*) as total_records,
        COUNT(DISTINCT user_id) as unique_users,
        country_code,
        location_type,
        COUNT(*) OVER (PARTITION BY country_code) as country_count,
        COUNT(*) OVER (PARTITION BY location_type) as type_count
      FROM user_location_history
      WHERE country_code IS NOT NULL
      GROUP BY country_code, location_type
    `;
        const result = await database_1.db.query(query);
        const stats = {
            totalRecords: 0,
            uniqueUsers: 0,
            countryCounts: {},
            locationTypes: {}
        };
        result.rows.forEach(row => {
            stats.totalRecords = parseInt(row.total_records);
            stats.uniqueUsers = parseInt(row.unique_users);
            if (row.country_code) {
                stats.countryCounts[row.country_code] = parseInt(row.country_count);
            }
            stats.locationTypes[row.location_type] = parseInt(row.type_count);
        });
        return stats;
    }
    /**
     * 檢測可疑的位置變更
     */
    static async detectSuspiciousLocationChanges(userId) {
        const recentLocations = await this.getUserLocationHistory(userId, 10);
        const reasons = [];
        let isSuspicious = false;
        if (recentLocations.length >= 2) {
            const latest = recentLocations[0];
            const previous = recentLocations[1];
            // 檢查短時間內的大距離移動
            if (latest.latitude && latest.longitude && previous.latitude && previous.longitude) {
                const timeDiff = latest.recordedAt.getTime() - previous.recordedAt.getTime();
                const hoursDiff = timeDiff / (1000 * 60 * 60);
                if (hoursDiff < 1) { // 1小時內
                    const distance = this.calculateDistance(previous.latitude, previous.longitude, latest.latitude, latest.longitude);
                    if (distance > 100) { // 超過100公里
                        isSuspicious = true;
                        reasons.push(`短時間內移動距離過大: ${distance.toFixed(2)}公里 在 ${hoursDiff.toFixed(1)}小時內`);
                    }
                }
            }
            // 檢查國家變更
            if (latest.countryCode && previous.countryCode && latest.countryCode !== previous.countryCode) {
                const timeDiff = latest.recordedAt.getTime() - previous.recordedAt.getTime();
                const hoursDiff = timeDiff / (1000 * 60 * 60);
                if (hoursDiff < 24) { // 24小時內跨國
                    isSuspicious = true;
                    reasons.push(`短時間內跨國移動: 從 ${previous.countryCode} 到 ${latest.countryCode}`);
                }
            }
        }
        // 檢查 VPN/代理使用
        const recentIP = await this.getUserIPHistory(userId, 5);
        const vpnCount = recentIP.filter(ip => ip.isVpn || ip.isProxy).length;
        if (vpnCount > 2) {
            isSuspicious = true;
            reasons.push('頻繁使用 VPN 或代理服務');
        }
        return {
            isSuspicious,
            reasons,
            recentLocations: recentLocations.slice(0, 5)
        };
    }
    /**
     * 清除用戶的當前位置標記
     */
    static async clearCurrentLocation(userId) {
        const query = `
      UPDATE user_location_history 
      SET is_current = false 
      WHERE user_id = $1 AND is_current = true
    `;
        await database_1.db.query(query, [userId]);
    }
    /**
     * 計算兩點間的距離（公里）
     */
    static calculateDistance(lat1, lon1, lat2, lon2) {
        const R = 6371; // 地球半徑（公里）
        const dLat = this.toRadians(lat2 - lat1);
        const dLon = this.toRadians(lon2 - lon1);
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
                Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }
    /**
     * 轉換角度為弧度
     */
    static toRadians(degrees) {
        return degrees * (Math.PI / 180);
    }
    /**
     * 映射資料庫行到 IPGeolocationRecord 物件
     */
    static mapRowToIPGeolocation(row) {
        return {
            id: row.id,
            userId: row.user_id,
            ipAddress: row.ip_address,
            countryCode: row.country_code,
            countryName: row.country_name,
            region: row.region,
            city: row.city,
            latitude: row.latitude ? parseFloat(row.latitude) : undefined,
            longitude: row.longitude ? parseFloat(row.longitude) : undefined,
            timezone: row.timezone,
            isp: row.isp,
            accuracyRadius: row.accuracy_radius,
            isVpn: row.is_vpn,
            isProxy: row.is_proxy,
            recordedAt: new Date(row.recorded_at)
        };
    }
    /**
     * 創建地理圍欄區域
     */
    static async createGeofenceZone(zoneData) {
        if (!zoneData.name) {
            throw new validation_1.ValidationError('驗證失敗', [
                { field: 'name', message: '區域名稱不能為空' }
            ]);
        }
        const query = `
      INSERT INTO geofence_zones (
        name, description, zone_type, center_latitude, center_longitude,
        radius_meters, polygon_coordinates, administrative_level, administrative_code,
        alert_on_entry, alert_on_exit, allowed_user_types, restriction_level, created_by
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      RETURNING *
    `;
        const values = [
            zoneData.name,
            zoneData.description || null,
            zoneData.zoneType,
            zoneData.centerLatitude || null,
            zoneData.centerLongitude || null,
            zoneData.radiusMeters || null,
            JSON.stringify(zoneData.polygonCoordinates || []),
            zoneData.administrativeLevel || null,
            zoneData.administrativeCode || null,
            zoneData.alertOnEntry || false,
            zoneData.alertOnExit || false,
            JSON.stringify(zoneData.allowedUserTypes || []),
            zoneData.restrictionLevel || 'monitor',
            zoneData.createdBy || null
        ];
        const result = await database_1.db.query(query, values);
        return this.mapRowToGeofenceZone(result.rows[0]);
    }
    /**
     * 檢查用戶是否在地理圍欄內
     */
    static async checkGeofenceViolations(userId, latitude, longitude) {
        const alerts = [];
        // 獲取所有活躍的地理圍欄
        const geofences = await this.getActiveGeofenceZones();
        for (const geofence of geofences) {
            const isInside = await this.isLocationInsideGeofence(latitude, longitude, geofence);
            const wasInside = await this.wasUserInGeofence(userId, geofence.id);
            // 檢查進入或離開事件
            if (isInside && !wasInside && geofence.alertOnEntry) {
                const alert = await this.createGeofenceAlert({
                    userId,
                    geofenceId: geofence.id,
                    alertType: 'entry',
                    alertMessage: `用戶進入限制區域: ${geofence.name}`,
                    severity: this.getAlertSeverity(geofence.restrictionLevel)
                });
                alerts.push(alert);
            }
            else if (!isInside && wasInside && geofence.alertOnExit) {
                const alert = await this.createGeofenceAlert({
                    userId,
                    geofenceId: geofence.id,
                    alertType: 'exit',
                    alertMessage: `用戶離開限制區域: ${geofence.name}`,
                    severity: this.getAlertSeverity(geofence.restrictionLevel)
                });
                alerts.push(alert);
            }
        }
        return alerts;
    }
    /**
     * 評估位置準確度
     */
    static async assessLocationAccuracy(locationId) {
        const location = await this.getLocationById(locationId);
        if (!location) {
            throw new Error('位置記錄不存在');
        }
        const factors = {
            sourceReliability: this.assessSourceReliability(location.locationType),
            dataConsistency: await this.assessDataConsistency(location),
            temporalConsistency: await this.assessTemporalConsistency(location.userId, location),
            spatialConsistency: await this.assessSpatialConsistency(location.userId, location),
            crossValidation: await this.assessCrossValidation(location)
        };
        const assessmentScore = Object.values(factors).reduce((sum, score) => sum + score, 0) / 5;
        const recommendations = this.generateAccuracyRecommendations(factors, location);
        const assessment = {
            locationId,
            assessmentScore,
            accuracyFactors: factors,
            recommendations,
            assessedAt: new Date()
        };
        // 儲存評估結果
        await this.saveAccuracyAssessment(assessment);
        return assessment;
    }
    /**
     * 追蹤位置變更歷史
     */
    static async trackLocationChange(userId, newLocation, changeReason) {
        const previousLocation = await this.getUserCurrentLocation(userId);
        let distanceFromPrevious;
        let timeFromPrevious;
        if (previousLocation && previousLocation.latitude && previousLocation.longitude &&
            newLocation.latitude && newLocation.longitude) {
            distanceFromPrevious = this.calculateDistance(previousLocation.latitude, previousLocation.longitude, newLocation.latitude, newLocation.longitude);
            timeFromPrevious = (newLocation.recordedAt.getTime() - previousLocation.recordedAt.getTime()) / (1000 * 60);
        }
        // 更新位置記錄
        const enhancedLocation = {
            ...newLocation,
            changeReason,
            previousLocationId: previousLocation?.id,
            distanceFromPrevious,
            timeFromPrevious
        };
        return await this.recordEnhancedUserLocation(enhancedLocation);
    }
    /**
     * 獲取位置變更統計
     */
    static async getLocationChangeStatistics(userId, days = 30) {
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);
        const query = `
      SELECT 
        COUNT(*) as total_changes,
        AVG(distance_from_previous) as avg_distance,
        MAX(distance_from_previous) as max_distance,
        change_reason,
        city,
        country_code,
        CASE 
          WHEN distance_from_previous > 500 AND time_from_previous < 60 THEN 1 
          ELSE 0 
        END as is_suspicious
      FROM user_location_history 
      WHERE user_id = $1 AND recorded_at >= $2
      AND distance_from_previous IS NOT NULL
    `;
        const result = await database_1.db.query(query, [userId, startDate]);
        const stats = {
            totalChanges: 0,
            averageDistance: 0,
            maxDistance: 0,
            frequentLocations: [],
            changeReasons: {},
            suspiciousChanges: 0
        };
        result.rows.forEach(row => {
            stats.totalChanges = parseInt(row.total_changes);
            stats.averageDistance = parseFloat(row.avg_distance) || 0;
            stats.maxDistance = parseFloat(row.max_distance) || 0;
            if (row.change_reason) {
                stats.changeReasons[row.change_reason] = (stats.changeReasons[row.change_reason] || 0) + 1;
            }
            if (row.is_suspicious === 1) {
                stats.suspiciousChanges++;
            }
            if (row.city && row.country_code) {
                const location = `${row.city}, ${row.country_code}`;
                const existing = stats.frequentLocations.find(l => l.location === location);
                if (existing) {
                    existing.count++;
                }
                else {
                    stats.frequentLocations.push({ location, count: 1 });
                }
            }
        });
        stats.frequentLocations.sort((a, b) => b.count - a.count);
        stats.frequentLocations = stats.frequentLocations.slice(0, 10);
        return stats;
    }
    /**
     * 私有方法：記錄增強的用戶位置
     */
    static async recordEnhancedUserLocation(locationData) {
        // 如果這是當前位置，先將其他位置設為非當前
        if (locationData.isCurrent) {
            await this.clearCurrentLocation(locationData.userId);
        }
        const query = `
      INSERT INTO user_location_history (
        user_id, location_type, country_code, region, city,
        latitude, longitude, accuracy_level, confidence_score, accuracy_radius,
        source_info, is_current, change_reason, previous_location_id,
        distance_from_previous, time_from_previous
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
      RETURNING *
    `;
        const values = [
            locationData.userId,
            locationData.locationType,
            locationData.countryCode || null,
            locationData.region || null,
            locationData.city || null,
            locationData.latitude || null,
            locationData.longitude || null,
            locationData.accuracyLevel,
            locationData.confidenceScore,
            locationData.accuracyRadius || null,
            JSON.stringify(locationData.sourceInfo || {}),
            locationData.isCurrent || false,
            locationData.changeReason || null,
            locationData.previousLocationId || null,
            locationData.distanceFromPrevious || null,
            locationData.timeFromPrevious || null
        ];
        const result = await database_1.db.query(query, values);
        return this.mapRowToUserLocation(result.rows[0]);
    }
    /**
     * 私有方法：獲取活躍的地理圍欄區域
     */
    static async getActiveGeofenceZones() {
        const query = 'SELECT * FROM geofence_zones WHERE is_active = true';
        const result = await database_1.db.query(query);
        return result.rows.map(row => this.mapRowToGeofenceZone(row));
    }
    /**
     * 私有方法：檢查位置是否在地理圍欄內
     */
    static async isLocationInsideGeofence(latitude, longitude, geofence) {
        if (geofence.zoneType === 'circular' && geofence.centerLatitude && geofence.centerLongitude && geofence.radiusMeters) {
            const distance = this.calculateDistance(latitude, longitude, geofence.centerLatitude, geofence.centerLongitude);
            return distance * 1000 <= geofence.radiusMeters; // 轉換為公尺
        }
        // 其他類型的地理圍欄檢查可以在這裡實現
        return false;
    }
    /**
     * 私有方法：檢查用戶之前是否在地理圍欄內
     */
    static async wasUserInGeofence(userId, geofenceId) {
        const query = `
      SELECT COUNT(*) as count
      FROM geofence_user_status 
      WHERE user_id = $1 AND geofence_id = $2 AND is_inside = true
    `;
        const result = await database_1.db.query(query, [userId, geofenceId]);
        return parseInt(result.rows[0].count) > 0;
    }
    /**
     * 私有方法：創建地理圍欄警報
     */
    static async createGeofenceAlert(alertData) {
        const query = `
      INSERT INTO geofence_alerts (user_id, geofence_id, alert_type, alert_message, severity)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
        const values = [
            alertData.userId,
            alertData.geofenceId,
            alertData.alertType,
            alertData.alertMessage,
            alertData.severity
        ];
        const result = await database_1.db.query(query, values);
        return this.mapRowToGeofenceAlert(result.rows[0]);
    }
    /**
     * 私有方法：獲取警報嚴重程度
     */
    static getAlertSeverity(restrictionLevel) {
        switch (restrictionLevel) {
            case 'block': return 'critical';
            case 'warning': return 'high';
            case 'monitor': return 'medium';
            default: return 'low';
        }
    }
    /**
     * 私有方法：評估來源可靠性
     */
    static assessSourceReliability(locationType) {
        const reliabilityScores = {
            'gps': 90,
            'manual': 70,
            'ip_based': 50,
            'inferred': 30
        };
        return reliabilityScores[locationType] || 0;
    }
    /**
     * 私有方法：評估數據一致性
     */
    static async assessDataConsistency(location) {
        // 檢查位置數據的內部一致性
        let score = 100;
        if (location.latitude && location.longitude) {
            // 檢查座標是否在合理範圍內
            if (Math.abs(location.latitude) > 90 || Math.abs(location.longitude) > 180) {
                score -= 50;
            }
        }
        // 檢查準確度級別與座標精度的一致性
        if (location.accuracyLevel === 'precise' && (!location.latitude || !location.longitude)) {
            score -= 30;
        }
        return Math.max(0, score);
    }
    /**
     * 私有方法：評估時間一致性
     */
    static async assessTemporalConsistency(userId, location) {
        const recentLocations = await this.getUserLocationHistory(userId, 5);
        if (recentLocations.length < 2) {
            return 100; // 沒有足夠的歷史數據
        }
        let score = 100;
        // 檢查時間順序的合理性
        for (let i = 1; i < recentLocations.length; i++) {
            const current = recentLocations[i - 1];
            const previous = recentLocations[i];
            if (current.recordedAt <= previous.recordedAt) {
                score -= 20; // 時間順序錯誤
            }
        }
        return Math.max(0, score);
    }
    /**
     * 私有方法：評估空間一致性
     */
    static async assessSpatialConsistency(userId, location) {
        if (!location.latitude || !location.longitude) {
            return 50; // 沒有精確座標
        }
        const recentLocations = await this.getUserLocationHistory(userId, 3);
        if (recentLocations.length < 2) {
            return 100; // 沒有足夠的歷史數據
        }
        let score = 100;
        // 檢查移動速度的合理性
        for (let i = 1; i < recentLocations.length; i++) {
            const current = recentLocations[i - 1];
            const previous = recentLocations[i];
            if (current.latitude && current.longitude && previous.latitude && previous.longitude) {
                const distance = this.calculateDistance(current.latitude, current.longitude, previous.latitude, previous.longitude);
                const timeDiff = (current.recordedAt.getTime() - previous.recordedAt.getTime()) / (1000 * 60 * 60); // 小時
                const speed = distance / timeDiff; // 公里/小時
                if (speed > 1000) { // 超過 1000 公里/小時（不合理的速度）
                    score -= 40;
                }
                else if (speed > 500) { // 超過 500 公里/小時（可疑的速度）
                    score -= 20;
                }
            }
        }
        return Math.max(0, score);
    }
    /**
     * 私有方法：評估交叉驗證
     */
    static async assessCrossValidation(location) {
        // 這裡可以實現與其他數據源的交叉驗證
        // 例如：IP 地理定位、時區檢查等
        return 80; // 暫時返回固定值
    }
    /**
     * 私有方法：生成準確度建議
     */
    static generateAccuracyRecommendations(factors, location) {
        const recommendations = [];
        if (factors.sourceReliability < 70) {
            recommendations.push('建議使用更可靠的定位來源（如 GPS）');
        }
        if (factors.dataConsistency < 80) {
            recommendations.push('檢查位置數據的完整性和格式');
        }
        if (factors.temporalConsistency < 80) {
            recommendations.push('驗證位置記錄的時間順序');
        }
        if (factors.spatialConsistency < 70) {
            recommendations.push('檢查位置變更的合理性，可能存在異常移動');
        }
        if (factors.crossValidation < 70) {
            recommendations.push('建議進行多源數據驗證');
        }
        return recommendations;
    }
    /**
     * 私有方法：儲存準確度評估結果
     */
    static async saveAccuracyAssessment(assessment) {
        const query = `
      INSERT INTO location_accuracy_assessments (
        location_id, assessment_score, accuracy_factors, recommendations
      )
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (location_id) 
      DO UPDATE SET 
        assessment_score = $2,
        accuracy_factors = $3,
        recommendations = $4,
        assessed_at = NOW()
    `;
        const values = [
            assessment.locationId,
            assessment.assessmentScore,
            JSON.stringify(assessment.accuracyFactors),
            JSON.stringify(assessment.recommendations)
        ];
        await database_1.db.query(query, values);
    }
    /**
     * 私有方法：根據 ID 獲取位置記錄
     */
    static async getLocationById(locationId) {
        const query = 'SELECT * FROM user_location_history WHERE id = $1';
        const result = await database_1.db.query(query, [locationId]);
        if (result.rows.length === 0) {
            return null;
        }
        return this.mapRowToUserLocation(result.rows[0]);
    }
    /**
     * 映射資料庫行到 GeofenceZone 物件
     */
    static mapRowToGeofenceZone(row) {
        return {
            id: row.id,
            name: row.name,
            description: row.description,
            zoneType: row.zone_type,
            centerLatitude: row.center_latitude ? parseFloat(row.center_latitude) : undefined,
            centerLongitude: row.center_longitude ? parseFloat(row.center_longitude) : undefined,
            radiusMeters: row.radius_meters,
            polygonCoordinates: typeof row.polygon_coordinates === 'string'
                ? JSON.parse(row.polygon_coordinates)
                : row.polygon_coordinates,
            administrativeLevel: row.administrative_level,
            administrativeCode: row.administrative_code,
            isActive: row.is_active,
            alertOnEntry: row.alert_on_entry,
            alertOnExit: row.alert_on_exit,
            allowedUserTypes: typeof row.allowed_user_types === 'string'
                ? JSON.parse(row.allowed_user_types)
                : row.allowed_user_types,
            restrictionLevel: row.restriction_level,
            createdBy: row.created_by,
            createdAt: new Date(row.created_at),
            updatedAt: new Date(row.updated_at)
        };
    }
    /**
     * 映射資料庫行到 GeofenceAlert 物件
     */
    static mapRowToGeofenceAlert(row) {
        return {
            id: row.id,
            userId: row.user_id,
            geofenceId: row.geofence_id,
            alertType: row.alert_type,
            locationId: row.location_id,
            alertMessage: row.alert_message,
            severity: row.severity,
            isResolved: row.is_resolved,
            resolvedBy: row.resolved_by,
            resolvedAt: row.resolved_at ? new Date(row.resolved_at) : undefined,
            createdAt: new Date(row.created_at)
        };
    }
    /**
     * 映射資料庫行到 UserLocationHistory 物件
     */
    static mapRowToUserLocation(row) {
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
exports.GeolocationModel = GeolocationModel;
exports.default = GeolocationModel;
//# sourceMappingURL=Geolocation.js.map