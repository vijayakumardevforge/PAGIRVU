package com.pagirvu.repository;

import com.pagirvu.entity.DistributionRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface DistributionRecordRepository extends JpaRepository<DistributionRecord, UUID> {
    List<DistributionRecord> findByDeliveryId(UUID deliveryId);
    List<DistributionRecord> findByNgoIdOrderByCreatedAtDesc(UUID ngoId);
    List<DistributionRecord> findByDelivery_DonationRequest_Donation_Provider_IdOrderByCreatedAtDesc(UUID providerId);
    List<DistributionRecord> findAllByOrderByCreatedAtDesc();

    @Query("SELECT dr FROM DistributionRecord dr JOIN FETCH dr.delivery JOIN FETCH dr.ngo ORDER BY dr.createdAt DESC")
    List<DistributionRecord> findAllWithDetails();

    @Query("""
            SELECT dr FROM DistributionRecord dr
            JOIN FETCH dr.delivery del
            JOIN FETCH del.donationRequest req
            JOIN FETCH req.donation d
            LEFT JOIN FETCH d.foodDetails
            LEFT JOIN FETCH d.goodsDetails
            JOIN FETCH dr.ngo
            WHERE d.provider.id = :providerId
            ORDER BY dr.createdAt DESC
            """)
    List<DistributionRecord> findByProviderIdWithDetails(@Param("providerId") UUID providerId);

    @Query("SELECT dr FROM DistributionRecord dr JOIN FETCH dr.delivery JOIN FETCH dr.ngo WHERE dr.ngo.id = :ngoId ORDER BY dr.createdAt DESC")
    List<DistributionRecord> findByNgoIdWithDetails(@Param("ngoId") UUID ngoId);
}
