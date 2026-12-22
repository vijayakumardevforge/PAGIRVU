package com.pagirvu.repository;

import com.pagirvu.entity.ProviderProfile;
import com.pagirvu.enums.ProviderClassification;
import com.pagirvu.enums.VerificationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProviderProfileRepository extends JpaRepository<ProviderProfile, UUID> {
    @Query("SELECT p FROM ProviderProfile p JOIN FETCH p.district JOIN FETCH p.user WHERE p.user.id = :userId")
    Optional<ProviderProfile> findByUserId(@Param("userId") UUID userId);

    @Query("SELECT p FROM ProviderProfile p JOIN FETCH p.district JOIN FETCH p.user")
    List<ProviderProfile> findAllWithDetails();

    @Query("SELECT p FROM ProviderProfile p JOIN FETCH p.district JOIN FETCH p.user WHERE p.id IN :ids")
    List<ProviderProfile> findByIdInWithDetails(@Param("ids") Collection<UUID> ids);
    Page<ProviderProfile> findByVerificationStatus(VerificationStatus status, Pageable pageable);
    Page<ProviderProfile> findByVerificationStatusIn(Collection<VerificationStatus> statuses, Pageable pageable);
    Page<ProviderProfile> findByProviderClassificationAndVerificationStatusIn(
            ProviderClassification classification, Collection<VerificationStatus> statuses, Pageable pageable);
    long countByVerificationStatus(VerificationStatus status);
}
