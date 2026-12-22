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
import java.util.EnumSet;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

public interface DonationRequestRepository extends JpaRepository<DonationRequest, UUID> {
    Collection<RequestStatus> ACTIVE_PENDING_STATUSES =
            EnumSet.of(RequestStatus.PENDING, RequestStatus.REVISION_PROPOSED);

    Page<DonationRequest> findByDonationIdOrderByRequestedAtDesc(UUID donationId, Pageable pageable);
    List<DonationRequest> findByDonationId(UUID donationId);
    List<DonationRequest> findByDonation_Provider_IdOrderByRequestedAtDesc(UUID providerId);
    List<DonationRequest> findByNgo_IdOrderByRequestedAtDesc(UUID ngoId);
    Page<DonationRequest> findByNgoIdOrderByRequestedAtDesc(UUID ngoId, Pageable pageable);

    @Query("""
            SELECT DISTINCT r FROM DonationRequest r
            JOIN FETCH r.donation d
            LEFT JOIN FETCH d.foodDetails
            LEFT JOIN FETCH d.goodsDetails
            JOIN FETCH d.district
            JOIN FETCH d.provider p
            LEFT JOIN FETCH p.district
            JOIN FETCH r.ngo n
            LEFT JOIN FETCH n.district
            LEFT JOIN FETCH r.requirement
            """)
    List<DonationRequest> findAllWithDetails();

    @Query("""
            SELECT DISTINCT r FROM DonationRequest r
            JOIN FETCH r.donation d
            LEFT JOIN FETCH d.foodDetails
            LEFT JOIN FETCH d.goodsDetails
            JOIN FETCH d.district
            JOIN FETCH d.provider p
            LEFT JOIN FETCH p.district
            JOIN FETCH r.ngo n
            LEFT JOIN FETCH n.district
            LEFT JOIN FETCH r.requirement
            WHERE p.id = :providerId
            ORDER BY r.requestedAt DESC
            """)
    List<DonationRequest> findByProviderIdWithDetails(@Param("providerId") UUID providerId);

    @Query("""
            SELECT DISTINCT r FROM DonationRequest r
            JOIN FETCH r.donation d
            LEFT JOIN FETCH d.foodDetails
            LEFT JOIN FETCH d.goodsDetails
            JOIN FETCH d.district
            JOIN FETCH d.provider p
            LEFT JOIN FETCH p.district
            JOIN FETCH r.ngo n
            LEFT JOIN FETCH n.district
            LEFT JOIN FETCH r.requirement
            WHERE n.id = :ngoId
            ORDER BY r.requestedAt DESC
            """)
    List<DonationRequest> findByNgoIdWithDetails(@Param("ngoId") UUID ngoId);
    boolean existsByDonationIdAndNgoIdAndRequestStatusIn(UUID donationId, UUID ngoId, Collection<RequestStatus> statuses);
    long countByDonationIdAndRequestStatusIn(UUID donationId, Collection<RequestStatus> statuses);

    @Query("SELECT r.donation.id, COUNT(r) FROM DonationRequest r WHERE r.donation.id IN :donationIds AND r.requestStatus IN :statuses GROUP BY r.donation.id")
    List<Object[]> countByDonationIdsAndStatusIn(
            @Param("donationIds") Collection<UUID> donationIds,
            @Param("statuses") Collection<RequestStatus> statuses
    );

    default Map<UUID, Integer> countActivePendingByDonationIds(Collection<UUID> donationIds) {
        Map<UUID, Integer> counts = new HashMap<>();
        if (donationIds == null || donationIds.isEmpty()) {
            return counts;
        }
        for (Object[] row : countByDonationIdsAndStatusIn(donationIds, ACTIVE_PENDING_STATUSES)) {
            if (row[0] instanceof UUID id && row[1] instanceof Number cnt) {
                counts.put(id, cnt.intValue());
            }
        }
        return counts;
    }

    @Query("SELECT r.donation.id FROM DonationRequest r WHERE r.id = :id")
    Optional<UUID> findDonationIdByRequestId(@Param("id") UUID id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM DonationRequest r JOIN FETCH r.donation d JOIN FETCH d.provider WHERE r.id = :id")
    Optional<DonationRequest> findByIdForUpdate(@Param("id") UUID id);
}
