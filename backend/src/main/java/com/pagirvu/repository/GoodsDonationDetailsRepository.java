package com.pagirvu.repository;

import com.pagirvu.entity.GoodsDonationDetails;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface GoodsDonationDetailsRepository extends JpaRepository<GoodsDonationDetails, UUID> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT g FROM GoodsDonationDetails g WHERE g.donation.id = :donationId")
    Optional<GoodsDonationDetails> findByDonationIdForUpdate(@Param("donationId") UUID donationId);
}
