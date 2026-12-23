package com.pagirvu.repository;

import com.pagirvu.entity.EmailVerificationOtp;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

public interface EmailVerificationOtpRepository extends JpaRepository<EmailVerificationOtp, UUID> {

    Optional<EmailVerificationOtp> findFirstByEmailOrderByCreatedAtDesc(String email);

    Optional<EmailVerificationOtp> findByProofTokenHash(String proofTokenHash);

    @Query("""
            SELECT COUNT(o)
            FROM EmailVerificationOtp o
            WHERE o.email = :email
              AND o.createdAt >= :dayStart
              AND o.createdAt < :dayEnd
            """)
    long countRequestsInWindow(
            @Param("email") String email,
            @Param("dayStart") OffsetDateTime dayStart,
            @Param("dayEnd") OffsetDateTime dayEnd
    );

    @Modifying
    @Query("""
            UPDATE EmailVerificationOtp o
            SET o.usedAt = :usedAt
            WHERE o.email = :email AND o.usedAt IS NULL
            """)
    int invalidateUnusedByEmail(@Param("email") String email, @Param("usedAt") OffsetDateTime usedAt);

    @Modifying
    @Query("""
            UPDATE EmailVerificationOtp o
            SET o.usedAt = :usedAt
            WHERE o.id = :id AND o.usedAt IS NULL
            """)
    int markProofUsedIfUnused(@Param("id") UUID id, @Param("usedAt") OffsetDateTime usedAt);
}
