package com.pagirvu.repository;

import com.pagirvu.entity.ProviderProfile;
import com.pagirvu.enums.ProviderClassification;
import com.pagirvu.enums.VerificationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.Optional;
import java.util.UUID;

public interface ProviderProfileRepository extends JpaRepository<ProviderProfile, UUID> {
    Optional<ProviderProfile> findByUserId(UUID userId);
    Page<ProviderProfile> findByVerificationStatus(VerificationStatus status, Pageable pageable);
    Page<ProviderProfile> findByVerificationStatusIn(Collection<VerificationStatus> statuses, Pageable pageable);
    Page<ProviderProfile> findByProviderClassificationAndVerificationStatusIn(
            ProviderClassification classification, Collection<VerificationStatus> statuses, Pageable pageable);
    long countByVerificationStatus(VerificationStatus status);
}
