package com.pagirvu.repository;

import com.pagirvu.entity.Delivery;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DeliveryRepository extends JpaRepository<Delivery, UUID> {
    Optional<Delivery> findFirstByDonationRequestIdOrderByUpdatedAtDesc(UUID donationRequestId);
    List<Delivery> findByDonationRequestIdOrderByUpdatedAtDesc(UUID donationRequestId);
    List<Delivery> findByDonationRequestIdInOrderByUpdatedAtDesc(Collection<UUID> donationRequestIds);
    List<Delivery> findByDonationRequest_Donation_Id(UUID donationId);
    Page<Delivery> findByDonationRequest_Donation_Provider_IdOrderByUpdatedAtDesc(UUID providerId, Pageable pageable);
    Page<Delivery> findByDonationRequest_Ngo_IdOrderByUpdatedAtDesc(UUID ngoId, Pageable pageable);
    List<Delivery> findByDonationRequest_Donation_Provider_IdOrderByUpdatedAtDesc(UUID providerId);
    List<Delivery> findByDonationRequest_Ngo_IdOrderByUpdatedAtDesc(UUID ngoId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT d FROM Delivery d WHERE d.id = :id")
    Optional<Delivery> findByIdForUpdate(@Param("id") UUID id);
}
