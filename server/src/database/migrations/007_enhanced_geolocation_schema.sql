-- 增強地理定位系統的資料庫 Schema

-- 為 user_location_history 表添加新欄位
ALTER TABLE user_location_history 
ADD COLUMN IF NOT EXISTS accuracy_radius INTEGER,
ADD COLUMN IF NOT EXISTS change_reason VARCHAR(255),
ADD COLUMN IF NOT EXISTS previous_location_id UUID REFERENCES user_location_history(id),
ADD COLUMN IF NOT EXISTS distance_from_previous DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS time_from_previous INTEGER;

-- 建立地理圍欄區域表
CREATE TABLE IF NOT EXISTS geofence_zones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    zone_type VARCHAR(20) NOT NULL CHECK (zone_type IN ('circular', 'polygon', 'administrative')),
    center_latitude DECIMAL(10,8),
    center_longitude DECIMAL(11,8),
    radius_meters INTEGER,
    polygon_coordinates JSONB DEFAULT '[]',
    administrative_level VARCHAR(20) CHECK (administrative_level IN ('country', 'state', 'city', 'district')),
    administrative_code VARCHAR(50),
    is_active BOOLEAN DEFAULT true,
    alert_on_entry BOOLEAN DEFAULT false,
    alert_on_exit BOOLEAN DEFAULT false,
    allowed_user_types JSONB DEFAULT '[]',
    restriction_level VARCHAR(20) DEFAULT 'monitor' CHECK (restriction_level IN ('warning', 'block', 'monitor')),
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 建立地理圍欄警報表
CREATE TABLE IF NOT EXISTS geofence_alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    geofence_id UUID NOT NULL REFERENCES geofence_zones(id) ON DELETE CASCADE,
    location_id UUID REFERENCES user_location_history(id),
    alert_type VARCHAR(20) NOT NULL CHECK (alert_type IN ('entry', 'exit', 'violation')),
    alert_message TEXT NOT NULL,
    severity VARCHAR(20) DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    is_resolved BOOLEAN DEFAULT false,
    resolved_by UUID REFERENCES users(id),
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 建立地理圍欄用戶狀態表（追蹤用戶是否在圍欄內）
CREATE TABLE IF NOT EXISTS geofence_user_status (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    geofence_id UUID NOT NULL REFERENCES geofence_zones(id) ON DELETE CASCADE,
    is_inside BOOLEAN NOT NULL,
    entered_at TIMESTAMP WITH TIME ZONE,
    exited_at TIMESTAMP WITH TIME ZONE,
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(user_id, geofence_id)
);

-- 建立位置準確度評估表
CREATE TABLE IF NOT EXISTS location_accuracy_assessments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    location_id UUID NOT NULL REFERENCES user_location_history(id) ON DELETE CASCADE,
    assessment_score DECIMAL(5,2) NOT NULL CHECK (assessment_score >= 0 AND assessment_score <= 100),
    accuracy_factors JSONB NOT NULL,
    recommendations JSONB DEFAULT '[]',
    assessed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(location_id)
);

-- 建立位置變更統計表
CREATE TABLE IF NOT EXISTS location_change_statistics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    statistics_date DATE NOT NULL DEFAULT CURRENT_DATE,
    total_changes INTEGER DEFAULT 0,
    average_distance DECIMAL(10,2),
    max_distance DECIMAL(10,2),
    suspicious_changes INTEGER DEFAULT 0,
    frequent_locations JSONB DEFAULT '[]',
    change_reasons JSONB DEFAULT '{}',
    
    UNIQUE(user_id, statistics_date)
);

-- 建立地理區域限制表
CREATE TABLE IF NOT EXISTS geographic_restrictions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    restriction_name VARCHAR(255) NOT NULL,
    restriction_type VARCHAR(20) NOT NULL CHECK (restriction_type IN ('country_ban', 'region_limit', 'city_only', 'custom')),
    target_user_type VARCHAR(10) CHECK (target_user_type IN ('employer', 'helper')),
    restricted_countries TEXT[],
    restricted_regions TEXT[],
    allowed_countries TEXT[],
    allowed_regions TEXT[],
    custom_zones UUID[] REFERENCES geofence_zones(id),
    is_active BOOLEAN DEFAULT true,
    violation_action VARCHAR(20) DEFAULT 'warning' CHECK (violation_action IN ('warning', 'suspend', 'block')),
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 建立位置驗證日誌表
CREATE TABLE IF NOT EXISTS location_verification_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES user_location_history(id) ON DELETE CASCADE,
    verification_type VARCHAR(20) NOT NULL CHECK (verification_type IN ('automatic', 'manual', 'cross_reference')),
    verification_result VARCHAR(20) NOT NULL CHECK (verification_result IN ('verified', 'suspicious', 'rejected')),
    verification_score DECIMAL(5,2),
    verification_notes TEXT,
    verified_by UUID REFERENCES users(id),
    verified_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 建立索引以提升查詢效能
CREATE INDEX IF NOT EXISTS idx_user_location_accuracy_radius ON user_location_history(accuracy_radius);
CREATE INDEX IF NOT EXISTS idx_user_location_change_reason ON user_location_history(change_reason);
CREATE INDEX IF NOT EXISTS idx_user_location_previous ON user_location_history(previous_location_id);
CREATE INDEX IF NOT EXISTS idx_user_location_distance ON user_location_history(distance_from_previous);

CREATE INDEX IF NOT EXISTS idx_geofence_zones_type ON geofence_zones(zone_type);
CREATE INDEX IF NOT EXISTS idx_geofence_zones_active ON geofence_zones(is_active);
CREATE INDEX IF NOT EXISTS idx_geofence_zones_location ON geofence_zones(center_latitude, center_longitude);
CREATE INDEX IF NOT EXISTS idx_geofence_zones_restriction ON geofence_zones(restriction_level);

CREATE INDEX IF NOT EXISTS idx_geofence_alerts_user ON geofence_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_geofence_alerts_geofence ON geofence_alerts(geofence_id);
CREATE INDEX IF NOT EXISTS idx_geofence_alerts_type ON geofence_alerts(alert_type);
CREATE INDEX IF NOT EXISTS idx_geofence_alerts_severity ON geofence_alerts(severity);
CREATE INDEX IF NOT EXISTS idx_geofence_alerts_resolved ON geofence_alerts(is_resolved);
CREATE INDEX IF NOT EXISTS idx_geofence_alerts_created ON geofence_alerts(created_at);

CREATE INDEX IF NOT EXISTS idx_geofence_user_status_user ON geofence_user_status(user_id);
CREATE INDEX IF NOT EXISTS idx_geofence_user_status_geofence ON geofence_user_status(geofence_id);
CREATE INDEX IF NOT EXISTS idx_geofence_user_status_inside ON geofence_user_status(is_inside);

CREATE INDEX IF NOT EXISTS idx_location_accuracy_score ON location_accuracy_assessments(assessment_score);
CREATE INDEX IF NOT EXISTS idx_location_accuracy_assessed ON location_accuracy_assessments(assessed_at);

CREATE INDEX IF NOT EXISTS idx_location_change_stats_user_date ON location_change_statistics(user_id, statistics_date);
CREATE INDEX IF NOT EXISTS idx_location_change_stats_suspicious ON location_change_statistics(suspicious_changes);

CREATE INDEX IF NOT EXISTS idx_geographic_restrictions_type ON geographic_restrictions(restriction_type);
CREATE INDEX IF NOT EXISTS idx_geographic_restrictions_user_type ON geographic_restrictions(target_user_type);
CREATE INDEX IF NOT EXISTS idx_geographic_restrictions_active ON geographic_restrictions(is_active);

CREATE INDEX IF NOT EXISTS idx_location_verification_user ON location_verification_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_location_verification_location ON location_verification_logs(location_id);
CREATE INDEX IF NOT EXISTS idx_location_verification_result ON location_verification_logs(verification_result);
CREATE INDEX IF NOT EXISTS idx_location_verification_verified ON location_verification_logs(verified_at);

-- 建立觸發器函數來更新位置變更統計
CREATE OR REPLACE FUNCTION update_location_change_statistics()
RETURNS TRIGGER AS $$
BEGIN
    -- 更新當日統計
    INSERT INTO location_change_statistics (
        user_id, statistics_date, total_changes, average_distance, max_distance, suspicious_changes
    )
    SELECT 
        NEW.user_id,
        CURRENT_DATE,
        1,
        NEW.distance_from_previous,
        NEW.distance_from_previous,
        CASE 
            WHEN NEW.distance_from_previous > 500 AND NEW.time_from_previous < 60 THEN 1 
            ELSE 0 
        END
    WHERE NEW.distance_from_previous IS NOT NULL
    ON CONFLICT (user_id, statistics_date)
    DO UPDATE SET
        total_changes = location_change_statistics.total_changes + 1,
        average_distance = (
            (location_change_statistics.average_distance * location_change_statistics.total_changes + 
             COALESCE(NEW.distance_from_previous, 0)) / 
            (location_change_statistics.total_changes + 1)
        ),
        max_distance = GREATEST(location_change_statistics.max_distance, COALESCE(NEW.distance_from_previous, 0)),
        suspicious_changes = location_change_statistics.suspicious_changes + 
            CASE 
                WHEN NEW.distance_from_previous > 500 AND NEW.time_from_previous < 60 THEN 1 
                ELSE 0 
            END;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 建立位置變更統計觸發器
DROP TRIGGER IF EXISTS location_change_stats_trigger ON user_location_history;
CREATE TRIGGER location_change_stats_trigger
    AFTER INSERT ON user_location_history
    FOR EACH ROW
    EXECUTE FUNCTION update_location_change_statistics();

-- 建立函數來自動評估位置準確度
CREATE OR REPLACE FUNCTION auto_assess_location_accuracy()
RETURNS TRIGGER AS $$
DECLARE
    source_score INTEGER;
    consistency_score INTEGER;
    overall_score DECIMAL(5,2);
BEGIN
    -- 基於來源類型計算基礎分數
    CASE NEW.location_type
        WHEN 'gps' THEN source_score := 90;
        WHEN 'manual' THEN source_score := 70;
        WHEN 'ip_based' THEN source_score := 50;
        WHEN 'inferred' THEN source_score := 30;
        ELSE source_score := 0;
    END CASE;
    
    -- 基於數據完整性計算一致性分數
    consistency_score := 100;
    
    IF NEW.latitude IS NULL OR NEW.longitude IS NULL THEN
        consistency_score := consistency_score - 30;
    END IF;
    
    IF NEW.accuracy_radius IS NULL OR NEW.accuracy_radius > 10000 THEN
        consistency_score := consistency_score - 20;
    END IF;
    
    overall_score := (source_score + consistency_score) / 2.0;
    
    -- 插入準確度評估
    INSERT INTO location_accuracy_assessments (
        location_id, assessment_score, accuracy_factors, recommendations
    )
    VALUES (
        NEW.id,
        overall_score,
        json_build_object(
            'sourceReliability', source_score,
            'dataConsistency', consistency_score,
            'temporalConsistency', 80,
            'spatialConsistency', 80,
            'crossValidation', 70
        ),
        CASE 
            WHEN overall_score < 60 THEN '["建議使用更可靠的定位來源", "檢查位置數據的完整性"]'::jsonb
            WHEN overall_score < 80 THEN '["考慮進行交叉驗證"]'::jsonb
            ELSE '[]'::jsonb
        END
    );
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 建立自動準確度評估觸發器
DROP TRIGGER IF EXISTS auto_accuracy_assessment_trigger ON user_location_history;
CREATE TRIGGER auto_accuracy_assessment_trigger
    AFTER INSERT ON user_location_history
    FOR EACH ROW
    EXECUTE FUNCTION auto_assess_location_accuracy();

-- 插入一些預設的地理圍欄區域
INSERT INTO geofence_zones (
    name, description, zone_type, center_latitude, center_longitude, radius_meters,
    alert_on_entry, alert_on_exit, restriction_level
) VALUES
(
    '香港特別行政區',
    '香港特別行政區邊界',
    'circular',
    22.3193,
    114.1694,
    50000,
    false,
    true,
    'monitor'
),
(
    '澳門特別行政區',
    '澳門特別行政區邊界',
    'circular',
    22.1987,
    113.5439,
    15000,
    false,
    true,
    'monitor'
),
(
    '深圳市',
    '深圳市邊界',
    'circular',
    22.5431,
    114.0579,
    40000,
    true,
    true,
    'warning'
)
ON CONFLICT DO NOTHING;

-- 插入一些預設的地理區域限制
INSERT INTO geographic_restrictions (
    restriction_name, restriction_type, target_user_type, 
    restricted_countries, violation_action
) VALUES
(
    '外傭工作地區限制',
    'country_ban',
    'helper',
    ARRAY['CN', 'KP', 'IR'],
    'warning'
),
(
    '僱主地區限制',
    'region_limit',
    'employer',
    ARRAY['某些限制地區'],
    'suspend'
)
ON CONFLICT DO NOTHING;

-- 建立視圖來簡化常用查詢
CREATE OR REPLACE VIEW location_summary AS
SELECT 
    ulh.user_id,
    ulh.country_code,
    ulh.region,
    ulh.city,
    ulh.location_type,
    ulh.confidence_score,
    laa.assessment_score,
    ulh.recorded_at,
    ulh.is_current,
    CASE 
        WHEN laa.assessment_score >= 80 THEN 'high'
        WHEN laa.assessment_score >= 60 THEN 'medium'
        ELSE 'low'
    END as accuracy_level
FROM user_location_history ulh
LEFT JOIN location_accuracy_assessments laa ON ulh.id = laa.location_id
WHERE ulh.is_current = true;

-- 建立地理圍欄警報摘要視圖
CREATE OR REPLACE VIEW geofence_alert_summary AS
SELECT 
    ga.user_id,
    gz.name as geofence_name,
    ga.alert_type,
    ga.severity,
    ga.is_resolved,
    ga.created_at,
    u.user_type,
    CASE u.user_type
        WHEN 'helper' THEN hp.name
        WHEN 'employer' THEN ep.contact_person
    END as user_name
FROM geofence_alerts ga
JOIN geofence_zones gz ON ga.geofence_id = gz.id
JOIN users u ON ga.user_id = u.id
LEFT JOIN helper_profiles hp ON ga.user_id = hp.user_id
LEFT JOIN employer_profiles ep ON ga.user_id = ep.user_id
ORDER BY ga.created_at DESC;

-- 建立位置變更趨勢視圖
CREATE OR REPLACE VIEW location_change_trends AS
SELECT 
    user_id,
    DATE_TRUNC('week', statistics_date) as week_start,
    AVG(total_changes) as avg_weekly_changes,
    AVG(average_distance) as avg_weekly_distance,
    SUM(suspicious_changes) as total_suspicious_changes
FROM location_change_statistics
GROUP BY user_id, DATE_TRUNC('week', statistics_date)
ORDER BY week_start DESC;

COMMENT ON TABLE geofence_zones IS '地理圍欄區域表 - 定義各種地理限制區域';
COMMENT ON TABLE geofence_alerts IS '地理圍欄警報表 - 記錄用戶進出限制區域的警報';
COMMENT ON TABLE geofence_user_status IS '地理圍欄用戶狀態表 - 追蹤用戶當前是否在圍欄內';
COMMENT ON TABLE location_accuracy_assessments IS '位置準確度評估表 - 評估位置數據的可靠性';
COMMENT ON TABLE location_change_statistics IS '位置變更統計表 - 統計用戶的位置變更模式';
COMMENT ON TABLE geographic_restrictions IS '地理區域限制表 - 定義用戶類型的地理限制';
COMMENT ON TABLE location_verification_logs IS '位置驗證日誌表 - 記錄位置數據的驗證過程';
COMMENT ON VIEW location_summary IS '位置摘要視圖 - 顯示用戶當前位置和準確度';
COMMENT ON VIEW geofence_alert_summary IS '地理圍欄警報摘要視圖 - 顯示警報詳情和用戶資訊';
COMMENT ON VIEW location_change_trends IS '位置變更趨勢視圖 - 分析用戶位置變更的週期性趨勢';