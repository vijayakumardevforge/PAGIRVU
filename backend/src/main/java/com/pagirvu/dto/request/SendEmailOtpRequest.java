package com.pagirvu.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record SendEmailOtpRequest(
        @NotBlank(message = "Email address is required")
        @Email(message = "Enter a valid email address")
        String email
) {
}
