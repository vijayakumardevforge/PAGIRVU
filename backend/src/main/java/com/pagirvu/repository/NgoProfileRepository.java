package com.pagirvu.repository;

import com.pagirvu.entity.NgoProfile;
import com.pagirvu.enums.AccountStatus;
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

public interface NgoProfileRepository extends JpaRepository<NgoProfile, UUID> {
    @Query("SELECT n FROM NgoProfile n JOIN FETCH n.district JOIN FETCH n.user WHERE n.user.id = :userId")
    Optional<NgoProfile> findByUserId(@Param("userId") UUID userId);

    @Query("SELECT n FROM NgoProfile n JOIN FETCH n.district JOIN FETCH n.user")
    List<NgoProfile> findAllWithDetails();

    @Query("SELECT n FROM NgoProfile n JOIN FETCH n.district JOIN FETCH n.user WHERE n.verificationStatus = :status AND n.user.accountStatus = :accountStatus ORDER BY n.trustName ASC")
    List<NgoProfile> findVerifiedActiveWithDetails(
            @Param("status") VerificationStatus status,
            @Param("accountStatus") AccountStatus accountStatus
    );

    @Query("SELECT n FROM NgoProfile n JOIN FETCH n.district JOIN FETCH n.user WHERE n.id IN :ids")
    List<NgoProfile> findByIdInWithDetails(@Param("ids") Collection<UUID> ids);

    List<NgoProfile> findByVerificationStatusOrderByTrustNameAsc(VerificationStatus status);
    List<NgoProfile> findByVerificationStatusAndUser_AccountStatusOrderByTrustNameAsc(
            VerificationStatus status, AccountStatus accountStatus);
    Page<NgoProfile> findByVerificationStatus(VerificationStatus status, Pageable pageable);
    long countByVerificationStatus(VerificationStatus status);
}
