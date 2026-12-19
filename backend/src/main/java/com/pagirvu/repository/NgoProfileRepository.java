package com.pagirvu.repository;

import com.pagirvu.entity.NgoProfile;
import com.pagirvu.enums.AccountStatus;
import com.pagirvu.enums.VerificationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface NgoProfileRepository extends JpaRepository<NgoProfile, UUID> {
    Optional<NgoProfile> findByUserId(UUID userId);
    List<NgoProfile> findByVerificationStatusOrderByTrustNameAsc(VerificationStatus status);
    List<NgoProfile> findByVerificationStatusAndUser_AccountStatusOrderByTrustNameAsc(
            VerificationStatus status, AccountStatus accountStatus);
    Page<NgoProfile> findByVerificationStatus(VerificationStatus status, Pageable pageable);
    long countByVerificationStatus(VerificationStatus status);
}
