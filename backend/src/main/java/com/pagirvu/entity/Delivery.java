package com.pagirvu.entity;

import com.pagirvu.enums.DeliveryStatus;
import jakarta.persistence.*;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.UUID;

@Entity
@Table(name = "deliveries")
public class Delivery {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "donation_request_id", nullable = false)
    private DonationRequest donationRequest;

    @Column(name = "batch_label", length = 120)
    private String batchLabel;

    @Column(name = "quantity_sent")
    private Integer quantitySent;

    @Column(name = "quantity_received")
    private Integer quantityReceived;

    @Column(name = "condition_note", columnDefinition = "TEXT")
    private String conditionNote;

    @Column(name = "discrepancy_flagged", nullable = false)
    private boolean discrepancyFlagged = false;

    @Column(name = "discrepancy_resolution_note", columnDefinition = "TEXT")
    private String discrepancyResolutionNote;

    @Column(name = "pickup_contact", nullable = false, length = 150)
    private String pickupContact;

    @Column(name = "pickup_scheduled_at")
    private OffsetDateTime pickupScheduledAt;

    @Column(name = "actual_pickup_at")
    private OffsetDateTime actualPickupAt;

    @Column(name = "delivery_completed_at")
    private OffsetDateTime deliveryCompletedAt;

    @Enumerated(EnumType.STRING)
    @Column(name = "delivery_status", nullable = false, length = 30)
    private DeliveryStatus deliveryStatus = DeliveryStatus.SCHEDULED;

    @Column(name = "delivery_notes", columnDefinition = "TEXT")
    private String deliveryNotes;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        if (this.id == null) {
            this.id = UUID.randomUUID();
        }
        this.updatedAt = OffsetDateTime.now(ZoneOffset.UTC);
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = OffsetDateTime.now(ZoneOffset.UTC);
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public DonationRequest getDonationRequest() { return donationRequest; }
    public void setDonationRequest(DonationRequest donationRequest) { this.donationRequest = donationRequest; }
    public String getPickupContact() { return pickupContact; }
    public void setPickupContact(String pickupContact) { this.pickupContact = pickupContact; }
    public OffsetDateTime getPickupScheduledAt() { return pickupScheduledAt; }
    public void setPickupScheduledAt(OffsetDateTime pickupScheduledAt) { this.pickupScheduledAt = pickupScheduledAt; }
    public OffsetDateTime getActualPickupAt() { return actualPickupAt; }
    public void setActualPickupAt(OffsetDateTime actualPickupAt) { this.actualPickupAt = actualPickupAt; }
    public OffsetDateTime getDeliveryCompletedAt() { return deliveryCompletedAt; }
    public void setDeliveryCompletedAt(OffsetDateTime deliveryCompletedAt) { this.deliveryCompletedAt = deliveryCompletedAt; }
    public DeliveryStatus getDeliveryStatus() { return deliveryStatus; }
    public void setDeliveryStatus(DeliveryStatus deliveryStatus) { this.deliveryStatus = deliveryStatus; }
    public String getDeliveryNotes() { return deliveryNotes; }
    public void setDeliveryNotes(String deliveryNotes) { this.deliveryNotes = deliveryNotes; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(OffsetDateTime updatedAt) { this.updatedAt = updatedAt; }
    public String getBatchLabel() { return batchLabel; }
    public void setBatchLabel(String batchLabel) { this.batchLabel = batchLabel; }
    public Integer getQuantitySent() { return quantitySent; }
    public void setQuantitySent(Integer quantitySent) { this.quantitySent = quantitySent; }
    public Integer getQuantityReceived() { return quantityReceived; }
    public void setQuantityReceived(Integer quantityReceived) { this.quantityReceived = quantityReceived; }
    public String getConditionNote() { return conditionNote; }
    public void setConditionNote(String conditionNote) { this.conditionNote = conditionNote; }
    public boolean isDiscrepancyFlagged() { return discrepancyFlagged; }
    public void setDiscrepancyFlagged(boolean discrepancyFlagged) { this.discrepancyFlagged = discrepancyFlagged; }
    public String getDiscrepancyResolutionNote() { return discrepancyResolutionNote; }
    public void setDiscrepancyResolutionNote(String discrepancyResolutionNote) { this.discrepancyResolutionNote = discrepancyResolutionNote; }
}
