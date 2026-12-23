package com.pagirvu.dto.request;

import com.pagirvu.enums.ProviderClassification;
import com.pagirvu.validation.ValidPhoneNumber;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record ProviderRegistrationRequest(
        @NotBlank(message = "Full name is required")
        @Size(max = 150)
        String fullName,

        @NotBlank(message = "Email is required")
        @Email(message = "Invalid email format")
        @Size(max = 180)
        String email,

        @NotBlank(message = "Phone number is required")
        @ValidPhoneNumber
        String phoneNumber,

        @Size(max = 128, message = "Password must not exceed 128 characters")
        String password,

        @NotNull(message = "Provider classification is required")
        ProviderClassification providerClassification,

        Boolean offersFood,
        Boolean offersGoods,
        Boolean individualOrganizer,

        @Size(max = 200)
        String providerName,

        @Size(max = 100)
        String registrationNumber,

        @Email(message = "Invalid organisation contact email format")
        @Size(max = 180)
        String contactEmail,

        @Size(max = 32)
        String contactPhone,

        UUID districtId,
        String districtName,

        @Size(max = 500)
        String address,

        @DecimalMin(value = "-90.0", message = "Latitude must be >= -90")
        @DecimalMax(value = "90.0", message = "Latitude must be <= 90")
        Double latitude,

        @DecimalMin(value = "-180.0", message = "Longitude must be >= -180")
        @DecimalMax(value = "180.0", message = "Longitude must be <= 180")
        Double longitude,

        @Size(max = 2000)
        String description,

        @Valid
        EventOrganiserDetailsRequest eventOrganiserDetails,

        Boolean identityDeclarationAccepted,

        Boolean submitForReview,

        String googleIdToken,

        String emailVerificationToken
) {
}
