package com.pagirvu.entity;

import com.pagirvu.enums.DonationStatus;
import com.pagirvu.enums.DonationType;
import jakarta.persistence.*;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.UUID;

@Entity
@Table(name = "donations")
public class Donation {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "provider_id", nullable = false)
    private ProviderProfile provider;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "target_ngo_id")
    private NgoProfile targetNgo;

    @Enumerated(EnumType.STRING)
    @Column(name = "donation_type", nullable = false, length = 20)
    private DonationType donationType;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "district_id", nullable = false)
    private District district;

    @Column(name = "pickup_address", nullable = false, length = 500)
    private String pickupAddress;

    @Column
    private Double latitude;

    @Column
    private Double longitude;

    @Enumerated(EnumType.STRING)
    @Column(name = "donation_status", nullable = false, length = 30)
    private DonationStatus donationStatus = DonationStatus.AVAILABLE;

    @Column(name = "available_until")
    private OffsetDateTime availableUntil;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @OneToOne(mappedBy = "donation", cascade = CascadeType.ALL, fetch = FetchType.LAZY, orphanRemoval = true)
    private FoodDonationDetails foodDetails;

    @OneToOne(mappedBy = "donation", cascade = CascadeType.ALL, fetch = FetchType.LAZY, orphanRemoval = true)
    private GoodsDonationDetails goodsDetails;

    @PrePersist
    protected void onCreate() {
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        if (this.id == null) {
            this.id = UUID.randomUUID();
        }
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = OffsetDateTime.now(ZoneOffset.UTC);
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public ProviderProfile getProvider() { return provider; }
    public void setProvider(ProviderProfile provider) { this.provider = provider; }
    public NgoProfile getTargetNgo() { return targetNgo; }
    public void setTargetNgo(NgoProfile targetNgo) { this.targetNgo = targetNgo; }
    public DonationType getDonationType() { return donationType; }
    public void setDonationType(DonationType donationType) { this.donationType = donationType; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public District getDistrict() { return district; }
    public void setDistrict(District district) { this.district = district; }
    public String getPickupAddress() { return pickupAddress; }
    public void setPickupAddress(String pickupAddress) { this.pickupAddress = pickupAddress; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public DonationStatus getDonationStatus() { return donationStatus; }
    public void setDonationStatus(DonationStatus donationStatus) { this.donationStatus = donationStatus; }
    public OffsetDateTime getAvailableUntil() { return availableUntil; }
    public void setAvailableUntil(OffsetDateTime availableUntil) { this.availableUntil = availableUntil; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public FoodDonationDetails getFoodDetails() { return foodDetails; }
    public void setFoodDetails(FoodDonationDetails foodDetails) { this.foodDetails = foodDetails; }
    public GoodsDonationDetails getGoodsDetails() { return goodsDetails; }
    public void setGoodsDetails(GoodsDonationDetails goodsDetails) { this.goodsDetails = goodsDetails; }
}
