package com.pagirvu.dto.response;

import java.time.OffsetDateTime;
import java.util.UUID;

public record AuditLogResponse(
        UUID id,
        UUID actorUserId,
        String actorEmail,
        String action,
        String targetEntity,
        String targetId,
        String description,
        OffsetDateTime createdAt
) {
}
