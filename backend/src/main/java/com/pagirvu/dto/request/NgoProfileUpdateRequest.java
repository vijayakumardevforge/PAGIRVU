package com.pagirvu.dto.request;

import com.pagirvu.validation.ValidPhoneNumber;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record NgoProfileUpdateRequest(
        @NotBlank(message = "Trust or NGO name is required")
        @Size(max = 200)
        String trustName,

        @NotBlank(message = "Contact person is required")
        @Size(max = 150)
        String contactPerson,

        @NotBlank(message = "Contact email is required")
        @Email(message = "Invalid contact email format")
        @Size(max = 180)
        String contactEmail,

        @NotBlank(message = "Contact phone is required")
        @ValidPhoneNumber
        String contactPhone,

        UUID districtId,
        String districtName,

        @NotBlank(message = "Address is required")
        @Size(max = 500)
        String address,

        @DecimalMin("-90.0")
        @DecimalMax("90.0")
        Double latitude,

        @DecimalMin("-180.0")
        @DecimalMax("180.0")
        Double longitude,

        Boolean clearCoordinates,

        @NotBlank(message = "Registration details are required")
        @Size(max = 255)
        String registrationDetails,

        Boolean acceptsMoneyDonations
) {
}
