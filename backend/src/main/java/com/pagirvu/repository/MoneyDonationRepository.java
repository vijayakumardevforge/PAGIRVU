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

    @Query("SELECT COALESCE(SUM(m.confirmedAmount), 0) FROM MoneyDonation m WHERE m.confirmationStatus = :status AND m.confirmedAmount IS NOT NULL")
    BigDecimal sumConfirmedAmountByStatus(@Param("status") MoneyConfirmationStatus status);
}
