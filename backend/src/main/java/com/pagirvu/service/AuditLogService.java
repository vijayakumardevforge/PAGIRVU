package com.pagirvu.service;

import com.pagirvu.dto.response.AuditLogResponse;
import com.pagirvu.dto.response.PagedResponse;
import com.pagirvu.entity.AuditLog;
import com.pagirvu.entity.User;
import com.pagirvu.mapper.ProfileMapper;
import com.pagirvu.repository.AuditLogRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;
    private final ProfileMapper profileMapper;

    public AuditLogService(AuditLogRepository auditLogRepository, ProfileMapper profileMapper) {
        this.auditLogRepository = auditLogRepository;
        this.profileMapper = profileMapper;
    }

    @Transactional
    public void logAction(User actor, String action, String targetEntity, String targetId, String description) {
        AuditLog log = new AuditLog();
        log.setActorUser(actor);
        log.setAction(action);
        log.setTargetEntity(targetEntity);
        log.setTargetId(targetId);
        log.setDescription(description);
        auditLogRepository.save(log);
    }

    @Transactional(readOnly = true)
    public PagedResponse<AuditLogResponse> getAuditLogs(UUID actorUserId, Pageable pageable) {
        Page<AuditLog> page = actorUserId != null
                ? auditLogRepository.findByActorUserIdOrderByCreatedAtDesc(actorUserId, pageable)
                : auditLogRepository.findAllByOrderByCreatedAtDesc(pageable);
        return PagedResponse.fromPage(page, profileMapper::toAuditLogResponse);
    }
}
