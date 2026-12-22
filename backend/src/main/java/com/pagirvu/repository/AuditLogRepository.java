package com.pagirvu.repository;

import com.pagirvu.entity.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface AuditLogRepository extends JpaRepository<AuditLog, UUID> {
    Page<AuditLog> findAllByOrderByCreatedAtDesc(Pageable pageable);
    Page<AuditLog> findByActorUserIdOrderByCreatedAtDesc(UUID actorUserId, Pageable pageable);

    @Query("SELECT a FROM AuditLog a LEFT JOIN FETCH a.actorUser ORDER BY a.createdAt DESC")
    List<AuditLog> findRecentWithActor(Pageable pageable);

    @Query("SELECT a FROM AuditLog a LEFT JOIN FETCH a.actorUser WHERE a.actorUser.id = :actorUserId OR a.targetId = :targetOrgId ORDER BY a.createdAt DESC")
    Page<AuditLog> findScopedLogs(
            @Param("actorUserId") UUID actorUserId,
            @Param("targetOrgId") String targetOrgId,
            Pageable pageable
    );

    @Query("SELECT a FROM AuditLog a LEFT JOIN FETCH a.actorUser WHERE a.actorUser.id = :actorUserId OR a.targetId = :targetOrgId ORDER BY a.createdAt DESC")
    List<AuditLog> findScopedLogsRecent(
            @Param("actorUserId") UUID actorUserId,
            @Param("targetOrgId") String targetOrgId,
            Pageable pageable
    );
}
