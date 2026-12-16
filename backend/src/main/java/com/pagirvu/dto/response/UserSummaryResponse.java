package com.pagirvu.dto.response;

import com.pagirvu.enums.AccountStatus;
import com.pagirvu.enums.UserRole;

import java.time.OffsetDateTime;
import java.util.UUID;

public record UserSummaryResponse(
        UUID id,
        String fullName,
        String email,
        String phoneNumber,
        UserRole role,
        AccountStatus accountStatus,
        OffsetDateTime createdAt
) {
}
