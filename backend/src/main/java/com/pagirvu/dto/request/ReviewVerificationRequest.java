package com.pagirvu.dto.request;

import jakarta.validation.constraints.Size;

public record ReviewVerificationRequest(
        @Size(max = 2000)
        String reason
) {
}
