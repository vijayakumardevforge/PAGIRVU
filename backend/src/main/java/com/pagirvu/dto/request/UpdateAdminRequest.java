package com.pagirvu.dto.request;

import com.pagirvu.validation.ValidPhoneNumber;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateAdminRequest(
        @NotBlank(message = "Full name is required")
        @Size(max = 150)
        String fullName,

        @NotBlank(message = "Phone number is required")
        @ValidPhoneNumber
        String phoneNumber
) {
}
