package com.pagirvu.repository;

import com.pagirvu.entity.MoneyDonation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface MoneyDonationRepository extends JpaRepository<MoneyDonation, UUID> {
    List<MoneyDonation> findByDonorProviderIdOrderByCreatedAtDesc(UUID donorProviderId);
    List<MoneyDonation> findByNgoIdOrderByCreatedAtDesc(UUID ngoId);
    List<MoneyDonation> findAllByOrderByCreatedAtDesc();
}
