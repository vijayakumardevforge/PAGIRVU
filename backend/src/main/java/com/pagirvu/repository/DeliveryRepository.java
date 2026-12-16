package com.pagirvu.repository;

import com.pagirvu.entity.Delivery;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DeliveryRepository extends JpaRepository<Delivery, UUID> {
    Optional<Delivery> findFirstByDonationRequestIdOrderByUpdatedAtDesc(UUID donationRequestId);
    List<Delivery> findByDonationRequestIdOrderByUpdatedAtDesc(UUID donationRequestId);
    Page<Delivery> findByDonationRequest_Donation_Provider_IdOrderByUpdatedAtDesc(UUID providerId, Pageable pageable);
    Page<Delivery> findByDonationRequest_Ngo_IdOrderByUpdatedAtDesc(UUID ngoId, Pageable pageable);
    List<Delivery> findByDonationRequest_Donation_Provider_IdOrderByUpdatedAtDesc(UUID providerId);
    List<Delivery> findByDonationRequest_Ngo_IdOrderByUpdatedAtDesc(UUID ngoId);
}
