package com.pagirvu.dto.response;

import java.time.OffsetDateTime;
import java.util.UUID;

public record ContactMessageResponse(
        UUID id,
        String name,
        String email,
        String organisationName,
        String subject,
        String message,
        OffsetDateTime submittedAt
) {
}
