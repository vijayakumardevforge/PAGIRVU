package com.pagirvu.entity;

import com.pagirvu.enums.MoneyConfirmationStatus;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.UUID;

@Entity
@Table(name = "money_donations")
public class MoneyDonation {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "donor_provider_id", nullable = false)
    private ProviderProfile donorProvider;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ngo_id", nullable = false)
    private NgoProfile ngo;

    @Column(name = "reported_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal reportedAmount;

    @Column(nullable = false, length = 10)
    private String currency = "INR";

    @Column(name = "contribution_date", nullable = false)
    private LocalDate contributionDate;

    @Column(name = "reference_note", nullable = false, length = 200)
    private String referenceNote;

    @Column(name = "donor_note", columnDefinition = "TEXT")
    private String donorNote;

    @Enumerated(EnumType.STRING)
    @Column(name = "confirmation_status", nullable = false, length = 30)
    private MoneyConfirmationStatus confirmationStatus = MoneyConfirmationStatus.REPORTED;

    @Column(name = "confirmed_amount", precision = 12, scale = 2)
    private BigDecimal confirmedAmount;

    @Column(name = "ngo_note", columnDefinition = "TEXT")
    private String ngoNote;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "confirmed_at")
    private OffsetDateTime confirmedAt;

    @PrePersist
    protected void onCreate() {
        if (this.id == null) {
            this.id = UUID.randomUUID();
        }
        this.createdAt = OffsetDateTime.now(ZoneOffset.UTC);
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public ProviderProfile getDonorProvider() { return donorProvider; }
    public void setDonorProvider(ProviderProfile donorProvider) { this.donorProvider = donorProvider; }
    public NgoProfile getNgo() { return ngo; }
    public void setNgo(NgoProfile ngo) { this.ngo = ngo; }
    public BigDecimal getReportedAmount() { return reportedAmount; }
    public void setReportedAmount(BigDecimal reportedAmount) { this.reportedAmount = reportedAmount; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    public LocalDate getContributionDate() { return contributionDate; }
    public void setContributionDate(LocalDate contributionDate) { this.contributionDate = contributionDate; }
    public String getReferenceNote() { return referenceNote; }
    public void setReferenceNote(String referenceNote) { this.referenceNote = referenceNote; }
    public String getDonorNote() { return donorNote; }
    public void setDonorNote(String donorNote) { this.donorNote = donorNote; }
    public MoneyConfirmationStatus getConfirmationStatus() { return confirmationStatus; }
    public void setConfirmationStatus(MoneyConfirmationStatus confirmationStatus) { this.confirmationStatus = confirmationStatus; }
    public BigDecimal getConfirmedAmount() { return confirmedAmount; }
    public void setConfirmedAmount(BigDecimal confirmedAmount) { this.confirmedAmount = confirmedAmount; }
    public String getNgoNote() { return ngoNote; }
    public void setNgoNote(String ngoNote) { this.ngoNote = ngoNote; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public OffsetDateTime getConfirmedAt() { return confirmedAt; }
    public void setConfirmedAt(OffsetDateTime confirmedAt) { this.confirmedAt = confirmedAt; }
}
