package com.pagirvu.dto.request;

import com.pagirvu.enums.AccountStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateAccountStatusRequest(
        @NotNull(message = "Account status is required")
        AccountStatus accountStatus,

        @Size(max = 1000)
        String reason
) {
}
