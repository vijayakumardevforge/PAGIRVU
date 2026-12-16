package com.pagirvu.repository;

import com.pagirvu.entity.NgoPaymentDetails;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface NgoPaymentDetailsRepository extends JpaRepository<NgoPaymentDetails, UUID> {
    Optional<NgoPaymentDetails> findByNgoId(UUID ngoId);
}
