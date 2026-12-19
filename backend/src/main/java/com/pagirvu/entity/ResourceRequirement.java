package com.pagirvu.entity;

import com.pagirvu.enums.DonationType;
import com.pagirvu.enums.GoodsCategory;
import com.pagirvu.enums.MealCategory;
import com.pagirvu.enums.RequirementStatus;
import jakarta.persistence.*;

import java.time.LocalDate;
import com.pagirvu.util.IstClock;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "resource_requirements")
public class ResourceRequirement {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ngo_id", nullable = false)
    private NgoProfile ngo;

    @Enumerated(EnumType.STRING)
    @Column(name = "donation_type", nullable = false, length = 20)
    private DonationType donationType;

    @Column(nullable = false, length = 200)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(name = "meal_category", length = 30)
    private MealCategory mealCategory;

    @Enumerated(EnumType.STRING)
    @Column(name = "goods_category", length = 50)
    private GoodsCategory goodsCategory;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "required_quantity", nullable = false)
    private Integer requiredQuantity;

    @Column(name = "estimated_people")
    private Integer estimatedPeople;

    @Column(name = "quantity_unit", nullable = false, length = 30)
    private String quantityUnit;

    @Column(name = "required_date", nullable = false)
    private LocalDate requiredDate;

    @Column(nullable = false, length = 500)
    private String location;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private RequirementStatus status = RequirementStatus.OPEN;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        OffsetDateTime now = IstClock.now();
        if (this.id == null) {
            this.id = UUID.randomUUID();
        }
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = IstClock.now();
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public NgoProfile getNgo() { return ngo; }
    public void setNgo(NgoProfile ngo) { this.ngo = ngo; }
    public DonationType getDonationType() { return donationType; }
    public void setDonationType(DonationType donationType) { this.donationType = donationType; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public MealCategory getMealCategory() { return mealCategory; }
    public void setMealCategory(MealCategory mealCategory) { this.mealCategory = mealCategory; }
    public GoodsCategory getGoodsCategory() { return goodsCategory; }
    public void setGoodsCategory(GoodsCategory goodsCategory) { this.goodsCategory = goodsCategory; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public Integer getRequiredQuantity() { return requiredQuantity; }
    public void setRequiredQuantity(Integer requiredQuantity) { this.requiredQuantity = requiredQuantity; }
    public Integer getEstimatedPeople() { return estimatedPeople; }
    public void setEstimatedPeople(Integer estimatedPeople) { this.estimatedPeople = estimatedPeople; }
    public String getQuantityUnit() { return quantityUnit; }
    public void setQuantityUnit(String quantityUnit) { this.quantityUnit = quantityUnit; }
    public LocalDate getRequiredDate() { return requiredDate; }
    public void setRequiredDate(LocalDate requiredDate) { this.requiredDate = requiredDate; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public RequirementStatus getStatus() { return status; }
    public void setStatus(RequirementStatus status) { this.status = status; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
}
