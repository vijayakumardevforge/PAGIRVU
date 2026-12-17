-- Silently record unique website visitor IP + device pairs in PostgreSQL.
-- Same IP + same device is deduplicated by uk_visitor_ip_logs_ip_device;
-- different IP OR same IP with a different mobile/device adds a new row.

CREATE TABLE IF NOT EXISTS visitor_ip_logs (
    id UUID PRIMARY KEY,
    ip_address VARCHAR(64) NOT NULL,
    device_name VARCHAR(255) NOT NULL,
    device_type VARCHAR(30) NOT NULL DEFAULT 'DESKTOP',
    os_name VARCHAR(100),
    browser_name VARCHAR(100),
    user_agent TEXT,
    visit_count BIGINT NOT NULL DEFAULT 1,
    first_visited_at TIMESTAMP WITH TIME ZONE NOT NULL,
    last_visited_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uk_visitor_ip_logs_ip_device UNIQUE (ip_address, device_name)
);

CREATE INDEX IF NOT EXISTS idx_visitor_ip_logs_ip ON visitor_ip_logs (ip_address);
CREATE INDEX IF NOT EXISTS idx_visitor_ip_logs_last_visited ON visitor_ip_logs (last_visited_at DESC);
