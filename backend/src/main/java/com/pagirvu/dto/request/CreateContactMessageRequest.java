package com.pagirvu.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateContactMessageRequest(
        @NotBlank(message = "Name is required")
        @Size(max = 150)
        String name,

        @NotBlank(message = "Email is required")
        @Email(message = "Invalid email format")
        @Size(max = 180)
        String email,

        @Size(max = 200)
        String organisationName,

        @NotBlank(message = "Subject is required")
        @Size(max = 250)
        String subject,

        @NotBlank(message = "Message is required")
        @Size(max = 3000)
        String message
) {
}
