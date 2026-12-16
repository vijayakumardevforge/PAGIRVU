package com.pagirvu.repository;

import com.pagirvu.entity.FoodDonationDetails;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface FoodDonationDetailsRepository extends JpaRepository<FoodDonationDetails, UUID> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT f FROM FoodDonationDetails f WHERE f.donation.id = :donationId")
    Optional<FoodDonationDetails> findByDonationIdForUpdate(@Param("donationId") UUID donationId);
}
