package com.pagirvu.entity;

import com.pagirvu.util.IstClock;
import jakarta.persistence.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(
        name = "visitor_ip_logs",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_visitor_ip_logs_ip_device", columnNames = {"ip_address", "device_name"})
        }
)
public class VisitorIpLog {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @Column(name = "ip_address", nullable = false, length = 64)
    private String ipAddress;

    @Column(name = "device_name", nullable = false, length = 255)
    private String deviceName;

    @Column(name = "device_type", nullable = false, length = 30)
    private String deviceType = "DESKTOP";

    @Column(name = "os_name", length = 100)
    private String osName;

    @Column(name = "browser_name", length = 100)
    private String browserName;

    @Column(name = "user_agent", columnDefinition = "TEXT")
    private String userAgent;

    @Column(name = "visit_count", nullable = false)
    private long visitCount = 1L;

    @Column(name = "first_visited_at", nullable = false, updatable = false)
    private OffsetDateTime firstVisitedAt;

    @Column(name = "last_visited_at", nullable = false)
    private OffsetDateTime lastVisitedAt;

    @PrePersist
    protected void onCreate() {
        if (this.id == null) {
            this.id = UUID.randomUUID();
        }
        OffsetDateTime now = IstClock.now();
        if (this.firstVisitedAt == null) {
            this.firstVisitedAt = now;
        }
        if (this.lastVisitedAt == null) {
            this.lastVisitedAt = now;
        }
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public String getIpAddress() { return ipAddress; }
    public void setIpAddress(String ipAddress) { this.ipAddress = ipAddress; }
    public String getDeviceName() { return deviceName; }
    public void setDeviceName(String deviceName) { this.deviceName = deviceName; }
    public String getDeviceType() { return deviceType; }
    public void setDeviceType(String deviceType) { this.deviceType = deviceType; }
    public String getOsName() { return osName; }
    public void setOsName(String osName) { this.osName = osName; }
    public String getBrowserName() { return browserName; }
    public void setBrowserName(String browserName) { this.browserName = browserName; }
    public String getUserAgent() { return userAgent; }
    public void setUserAgent(String userAgent) { this.userAgent = userAgent; }
    public long getVisitCount() { return visitCount; }
    public void setVisitCount(long visitCount) { this.visitCount = visitCount; }
    public OffsetDateTime getFirstVisitedAt() { return firstVisitedAt; }
    public void setFirstVisitedAt(OffsetDateTime firstVisitedAt) { this.firstVisitedAt = firstVisitedAt; }
    public OffsetDateTime getLastVisitedAt() { return lastVisitedAt; }
    public void setLastVisitedAt(OffsetDateTime lastVisitedAt) { this.lastVisitedAt = lastVisitedAt; }
}
