package com.pagirvu.repository;

import com.pagirvu.entity.PasswordResetToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, UUID> {

    Optional<PasswordResetToken> findByTokenHash(String tokenHash);

    @Query("""
            SELECT COUNT(prt)
            FROM PasswordResetToken prt
            WHERE prt.user.id = :userId
              AND prt.createdAt >= :dayStart
              AND prt.createdAt < :dayEnd
            """)
    long countRequestsInWindow(
            @Param("userId") UUID userId,
            @Param("dayStart") OffsetDateTime dayStart,
            @Param("dayEnd") OffsetDateTime dayEnd
    );

    @Modifying
    @Query("""
            UPDATE PasswordResetToken prt
            SET prt.usedAt = :usedAt
            WHERE prt.user.id = :userId AND prt.usedAt IS NULL
            """)
    int invalidateUnusedByUserId(@Param("userId") UUID userId, @Param("usedAt") OffsetDateTime usedAt);

    @Modifying
    @Query("""
            UPDATE PasswordResetToken prt
            SET prt.usedAt = :usedAt
            WHERE prt.id = :id AND prt.usedAt IS NULL
            """)
    int markUsedIfUnused(@Param("id") UUID id, @Param("usedAt") OffsetDateTime usedAt);
}
