package com.pagirvu.entity;

import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(name = "districts")
public class District {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @Column(name = "district_name", nullable = false, unique = true, length = 100)
    private String districtName;

    @Column(name = "district_code", nullable = false, unique = true, length = 16)
    private String districtCode;

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public String getDistrictName() { return districtName; }
    public void setDistrictName(String districtName) { this.districtName = districtName; }
    public String getDistrictCode() { return districtCode; }
    public void setDistrictCode(String districtCode) { this.districtCode = districtCode; }
}
