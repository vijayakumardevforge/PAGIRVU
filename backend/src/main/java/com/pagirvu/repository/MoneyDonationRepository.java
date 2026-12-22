package com.pagirvu.repository;

import com.pagirvu.entity.MoneyDonation;
import com.pagirvu.enums.MoneyConfirmationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public interface MoneyDonationRepository extends JpaRepository<MoneyDonation, UUID> {
    List<MoneyDonation> findByDonorProviderIdOrderByCreatedAtDesc(UUID donorProviderId);
    List<MoneyDonation> findByNgoIdOrderByCreatedAtDesc(UUID ngoId);
    List<MoneyDonation> findAllByOrderByCreatedAtDesc();

    @Query("SELECT m FROM MoneyDonation m JOIN FETCH m.donorProvider JOIN FETCH m.ngo ORDER BY m.createdAt DESC")
    List<MoneyDonation> findAllWithDetails();

    @Query("SELECT m FROM MoneyDonation m JOIN FETCH m.donorProvider dp JOIN FETCH m.ngo WHERE dp.id = :donorProviderId ORDER BY m.createdAt DESC")
    List<MoneyDonation> findByDonorProviderIdWithDetails(@Param("donorProviderId") UUID donorProviderId);

    @Query("SELECT m FROM MoneyDonation m JOIN FETCH m.donorProvider JOIN FETCH m.ngo n WHERE n.id = :ngoId ORDER BY m.createdAt DESC")
    List<MoneyDonation> findByNgoIdWithDetails(@Param("ngoId") UUID ngoId);

    @Query("SELECT COALESCE(SUM(m.confirmedAmount), 0) FROM MoneyDonation m WHERE m.confirmationStatus = :status AND m.confirmedAmount IS NOT NULL")
    BigDecimal sumConfirmedAmountByStatus(@Param("status") MoneyConfirmationStatus status);
}
