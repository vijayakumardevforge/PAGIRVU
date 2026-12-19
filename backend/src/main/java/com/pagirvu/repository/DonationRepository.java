package com.pagirvu.repository;

import com.pagirvu.entity.Donation;
import com.pagirvu.enums.DonationType;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface DonationRepository extends JpaRepository<Donation, UUID>, JpaSpecificationExecutor<Donation> {
    Page<Donation> findByProviderIdOrderByCreatedAtDesc(UUID providerId, Pageable pageable);
    Page<Donation> findByProviderIdAndDonationTypeOrderByCreatedAtDesc(UUID providerId, DonationType donationType, Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT d FROM Donation d WHERE d.id = :id")
    Optional<Donation> findByIdForUpdate(@Param("id") UUID id);

    @Query("SELECT d.donationType FROM Donation d WHERE d.id = :id")
    Optional<DonationType> findDonationTypeById(@Param("id") UUID id);

    @Query("SELECT COALESCE(SUM(f.servingsCount), 0) FROM FoodDonationDetails f")
    long sumAllFoodServings();

    @Query("SELECT COALESCE(SUM(g.totalQuantity), 0) FROM GoodsDonationDetails g")
    long sumAllGoodsUnits();
}
