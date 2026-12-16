package com.pagirvu.dto.request;

import com.pagirvu.enums.VerificationStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ReviewNgoVerificationRequest(
        @NotNull(message = "Verification status is required")
        VerificationStatus verificationStatus,

        @Size(max = 2000)
        String rejectionReason
) {
}
