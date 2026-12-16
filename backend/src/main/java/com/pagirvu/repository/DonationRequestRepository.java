package com.pagirvu.repository;

import com.pagirvu.entity.DonationRequest;
import com.pagirvu.enums.RequestStatus;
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

public interface DonationRequestRepository extends JpaRepository<DonationRequest, UUID> {
    Page<DonationRequest> findByDonationIdOrderByRequestedAtDesc(UUID donationId, Pageable pageable);
    List<DonationRequest> findByDonationId(UUID donationId);
    List<DonationRequest> findByDonation_Provider_IdOrderByRequestedAtDesc(UUID providerId);
    List<DonationRequest> findByNgo_IdOrderByRequestedAtDesc(UUID ngoId);
    Page<DonationRequest> findByNgoIdOrderByRequestedAtDesc(UUID ngoId, Pageable pageable);
    boolean existsByDonationIdAndNgoIdAndRequestStatusIn(UUID donationId, UUID ngoId, Collection<RequestStatus> statuses);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM DonationRequest r JOIN FETCH r.donation d JOIN FETCH d.provider WHERE r.id = :id")
    Optional<DonationRequest> findByIdForUpdate(@Param("id") UUID id);
}
