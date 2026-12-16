package com.pagirvu.entity;

import com.pagirvu.enums.FoodType;
import com.pagirvu.enums.MealCategory;
import com.pagirvu.enums.ServingMethod;
import jakarta.persistence.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "food_donation_details")
public class FoodDonationDetails {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "donation_id", nullable = false, unique = true)
    private Donation donation;

    @Enumerated(EnumType.STRING)
    @Column(name = "food_type", nullable = false, length = 30)
    private FoodType foodType;

    @Enumerated(EnumType.STRING)
    @Column(name = "meal_category", nullable = false, length = 30)
    private MealCategory mealCategory;

    @Column(name = "preparation_packaging_description", nullable = false, columnDefinition = "TEXT")
    private String preparationPackagingDescription;

    @Enumerated(EnumType.STRING)
    @Column(name = "serving_method", nullable = false, length = 30)
    private ServingMethod servingMethod;

    @Column(name = "other_serving_description", columnDefinition = "TEXT")
    private String otherServingDescription;

    @Column(name = "servings_count", nullable = false)
    private Integer servingsCount;

    @Column(name = "remaining_servings", nullable = false)
    private Integer remainingServings;

    @Column(name = "preparation_datetime", nullable = false)
    private OffsetDateTime preparationDatetime;

    @Column(name = "best_before_datetime", nullable = false)
    private OffsetDateTime bestBeforeDatetime;

    @Column(name = "storage_instructions", columnDefinition = "TEXT")
    private String storageInstructions;

    @Column(name = "food_safety_information", columnDefinition = "TEXT")
    private String foodSafetyInformation;

    @Column(name = "unserved_human_consumable_confirmed", nullable = false)
    private boolean unservedHumanConsumableConfirmed = true;

    @Column(name = "allow_cross_district", nullable = false)
    private boolean allowCrossDistrict = false;

    @Column(name = "max_transport_distance_km")
    private Integer maxTransportDistanceKm;

    @Version
    @Column(nullable = false)
    private Long version = 0L;

    @PrePersist
    protected void onCreate() {
        if (this.id == null) {
            this.id = UUID.randomUUID();
        }
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public Donation getDonation() { return donation; }
    public void setDonation(Donation donation) { this.donation = donation; }
    public FoodType getFoodType() { return foodType; }
    public void setFoodType(FoodType foodType) { this.foodType = foodType; }
    public MealCategory getMealCategory() { return mealCategory; }
    public void setMealCategory(MealCategory mealCategory) { this.mealCategory = mealCategory; }
    public String getPreparationPackagingDescription() { return preparationPackagingDescription; }
    public void setPreparationPackagingDescription(String preparationPackagingDescription) { this.preparationPackagingDescription = preparationPackagingDescription; }
    public ServingMethod getServingMethod() { return servingMethod; }
    public void setServingMethod(ServingMethod servingMethod) { this.servingMethod = servingMethod; }
    public String getOtherServingDescription() { return otherServingDescription; }
    public void setOtherServingDescription(String otherServingDescription) { this.otherServingDescription = otherServingDescription; }
    public Integer getServingsCount() { return servingsCount; }
    public void setServingsCount(Integer servingsCount) { this.servingsCount = servingsCount; }
    public Integer getRemainingServings() { return remainingServings; }
    public void setRemainingServings(Integer remainingServings) { this.remainingServings = remainingServings; }
    public OffsetDateTime getPreparationDatetime() { return preparationDatetime; }
    public void setPreparationDatetime(OffsetDateTime preparationDatetime) { this.preparationDatetime = preparationDatetime; }
    public OffsetDateTime getBestBeforeDatetime() { return bestBeforeDatetime; }
    public void setBestBeforeDatetime(OffsetDateTime bestBeforeDatetime) { this.bestBeforeDatetime = bestBeforeDatetime; }
    public String getStorageInstructions() { return storageInstructions; }
    public void setStorageInstructions(String storageInstructions) { this.storageInstructions = storageInstructions; }
    public String getFoodSafetyInformation() { return foodSafetyInformation; }
    public void setFoodSafetyInformation(String foodSafetyInformation) { this.foodSafetyInformation = foodSafetyInformation; }
    public boolean isUnservedHumanConsumableConfirmed() { return unservedHumanConsumableConfirmed; }
    public void setUnservedHumanConsumableConfirmed(boolean unservedHumanConsumableConfirmed) { this.unservedHumanConsumableConfirmed = unservedHumanConsumableConfirmed; }
    public boolean isAllowCrossDistrict() { return allowCrossDistrict; }
    public void setAllowCrossDistrict(boolean allowCrossDistrict) { this.allowCrossDistrict = allowCrossDistrict; }
    public Integer getMaxTransportDistanceKm() { return maxTransportDistanceKm; }
    public void setMaxTransportDistanceKm(Integer maxTransportDistanceKm) { this.maxTransportDistanceKm = maxTransportDistanceKm; }
    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }
}
