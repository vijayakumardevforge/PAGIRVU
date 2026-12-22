package com.pagirvu.repository;

import com.pagirvu.entity.Donation;
import com.pagirvu.enums.AccountStatus;
import com.pagirvu.enums.DonationType;
import com.pagirvu.enums.VerificationStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DonationRepository extends JpaRepository<Donation, UUID>, JpaSpecificationExecutor<Donation> {

    @Override
    @EntityGraph(attributePaths = {"foodDetails", "goodsDetails", "district", "provider", "provider.district", "provider.user", "targetNgo", "targetNgo.district"})
    Page<Donation> findAll(Pageable pageable);

    @Override
    @EntityGraph(attributePaths = {"foodDetails", "goodsDetails", "district", "provider", "provider.district", "provider.user", "targetNgo", "targetNgo.district"})
    List<Donation> findAll(Specification<Donation> spec);

    @Override
    @EntityGraph(attributePaths = {"foodDetails", "goodsDetails", "district", "provider", "provider.district", "provider.user", "targetNgo", "targetNgo.district"})
    Page<Donation> findAll(Specification<Donation> spec, Pageable pageable);

    @EntityGraph(attributePaths = {"foodDetails", "goodsDetails", "district", "provider", "provider.district", "provider.user", "targetNgo", "targetNgo.district"})
    Page<Donation> findByProviderIdOrderByCreatedAtDesc(UUID providerId, Pageable pageable);

    @EntityGraph(attributePaths = {"foodDetails", "goodsDetails", "district", "provider", "provider.district", "provider.user", "targetNgo", "targetNgo.district"})
    Page<Donation> findByProviderIdAndDonationTypeOrderByCreatedAtDesc(UUID providerId, DonationType donationType, Pageable pageable);

    @Query("""
            SELECT DISTINCT d FROM Donation d
            LEFT JOIN FETCH d.foodDetails
            LEFT JOIN FETCH d.goodsDetails
            JOIN FETCH d.district
            JOIN FETCH d.provider p
            JOIN FETCH p.district
            JOIN FETCH p.user
            LEFT JOIN FETCH d.targetNgo tn
            LEFT JOIN FETCH tn.district
            ORDER BY d.createdAt DESC
            """)
    List<Donation> findAllWithDetails();

    @Query("""
            SELECT DISTINCT d FROM Donation d
            LEFT JOIN FETCH d.foodDetails
            LEFT JOIN FETCH d.goodsDetails
            JOIN FETCH d.district
            JOIN FETCH d.provider p
            JOIN FETCH p.district
            JOIN FETCH p.user
            LEFT JOIN FETCH d.targetNgo tn
            LEFT JOIN FETCH tn.district
            WHERE p.id = :providerId
            ORDER BY d.createdAt DESC
            """)
    List<Donation> findByProviderIdWithDetails(@Param("providerId") UUID providerId);

    @Query("""
            SELECT DISTINCT d FROM Donation d
            LEFT JOIN FETCH d.foodDetails
            LEFT JOIN FETCH d.goodsDetails
            JOIN FETCH d.district
            JOIN FETCH d.provider p
            JOIN FETCH p.district
            JOIN FETCH p.user u
            LEFT JOIN FETCH d.targetNgo tn
            WHERE (d.targetNgo IS NULL OR tn.id = :ngoId)
              AND p.verificationStatus = :verifiedStatus
              AND u.accountStatus = :activeStatus
            ORDER BY d.createdAt DESC
            """)
    List<Donation> findEligibleOpenDonationsWithDetails(
            @Param("ngoId") UUID ngoId,
            @Param("verifiedStatus") VerificationStatus verifiedStatus,
            @Param("activeStatus") AccountStatus activeStatus
    );

    @Query("""
            SELECT DISTINCT d FROM Donation d
            LEFT JOIN FETCH d.foodDetails
            LEFT JOIN FETCH d.goodsDetails
            JOIN FETCH d.district
            JOIN FETCH d.provider p
            JOIN FETCH p.district
            JOIN FETCH p.user
            LEFT JOIN FETCH d.targetNgo
            WHERE d.id IN :donationIds
            """)
    List<Donation> findByIdInWithDetails(@Param("donationIds") Collection<UUID> donationIds);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT d FROM Donation d WHERE d.id = :id")
    Optional<Donation> findByIdForUpdate(@Param("id") UUID id);

    @Query("SELECT d.donationType FROM Donation d WHERE d.id = :id")
    Optional<DonationType> findDonationTypeById(@Param("id") UUID id);

    @Query("SELECT COALESCE(SUM(f.servingsCount), 0) FROM FoodDonationDetails f")
    long sumAllFoodServings();

    @Query("SELECT COALESCE(SUM(g.totalQuantity), 0) FROM GoodsDonationDetails g")
    long sumAllGoodsUnits();

    @Query(value = """
            SELECT
                (SELECT COUNT(*) FROM provider_profiles WHERE verification_status = :verifiedStatus),
                (SELECT COUNT(*) FROM ngo_profiles WHERE verification_status = :verifiedStatus),
                (SELECT COALESCE(SUM(servings_count), 0) FROM food_donation_details),
                (SELECT COALESCE(SUM(total_quantity), 0) FROM goods_donation_details),
                (SELECT COALESCE(SUM(confirmed_amount), 0) FROM money_donations WHERE confirmation_status = :confirmedStatus AND confirmed_amount IS NOT NULL)
            """, nativeQuery = true)
    List<Object[]> fetchPublicSummaryAggregates(
            @Param("verifiedStatus") String verifiedStatus,
            @Param("confirmedStatus") String confirmedStatus
    );
}
