package com.pagirvu.repository;

import com.pagirvu.entity.DistributionRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface DistributionRecordRepository extends JpaRepository<DistributionRecord, UUID> {
    List<DistributionRecord> findByDeliveryId(UUID deliveryId);
    List<DistributionRecord> findByNgoIdOrderByCreatedAtDesc(UUID ngoId);
    List<DistributionRecord> findByDelivery_DonationRequest_Donation_Provider_IdOrderByCreatedAtDesc(UUID providerId);
    List<DistributionRecord> findAllByOrderByCreatedAtDesc();
}
