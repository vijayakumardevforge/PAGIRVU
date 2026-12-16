package com.pagirvu.entity;

import com.pagirvu.enums.GoodsCategory;
import com.pagirvu.enums.GoodsCondition;
import com.pagirvu.enums.GoodsUnit;
import jakarta.persistence.*;

import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "goods_donation_details")
public class GoodsDonationDetails {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "donation_id", nullable = false, unique = true)
    private Donation donation;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 50)
    private GoodsCategory category;

    @Enumerated(EnumType.STRING)
    @Column(name = "item_condition", nullable = false, length = 30)
    private GoodsCondition itemCondition;

    @Column(name = "total_quantity", nullable = false)
    private Integer totalQuantity;

    @Column(name = "remaining_quantity", nullable = false)
    private Integer remainingQuantity;

    @Enumerated(EnumType.STRING)
    @Column(name = "quantity_unit", nullable = false, length = 30)
    private GoodsUnit quantityUnit;

    @Column(name = "availability_date", nullable = false)
    private LocalDate availabilityDate;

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
    public GoodsCategory getCategory() { return category; }
    public void setCategory(GoodsCategory category) { this.category = category; }
    public GoodsCondition getItemCondition() { return itemCondition; }
    public void setItemCondition(GoodsCondition itemCondition) { this.itemCondition = itemCondition; }
    public Integer getTotalQuantity() { return totalQuantity; }
    public void setTotalQuantity(Integer totalQuantity) { this.totalQuantity = totalQuantity; }
    public Integer getRemainingQuantity() { return remainingQuantity; }
    public void setRemainingQuantity(Integer remainingQuantity) { this.remainingQuantity = remainingQuantity; }
    public GoodsUnit getQuantityUnit() { return quantityUnit; }
    public void setQuantityUnit(GoodsUnit quantityUnit) { this.quantityUnit = quantityUnit; }
    public LocalDate getAvailabilityDate() { return availabilityDate; }
    public void setAvailabilityDate(LocalDate availabilityDate) { this.availabilityDate = availabilityDate; }
    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }
}
