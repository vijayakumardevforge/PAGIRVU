package com.pagirvu.dto.request;

import com.pagirvu.enums.ProviderClassification;
import com.pagirvu.validation.ValidPhoneNumber;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record ProviderProfileUpdateRequest(
        @Size(max = 200)
        String providerName,

        ProviderClassification providerClassification,
        Boolean offersFood,
        Boolean offersGoods,

        @Size(max = 100)
        String registrationNumber,

        @Email(message = "Invalid contact email format")
        @Size(max = 180)
        String contactEmail,

        @ValidPhoneNumber
        @Size(max = 32)
        String contactPhone,

        UUID districtId,
        String districtName,

        @Size(max = 500)
        String address,

        @DecimalMin("-90.0")
        @DecimalMax("90.0")
        Double latitude,

        @DecimalMin("-180.0")
        @DecimalMax("180.0")
        Double longitude,

        Boolean clearCoordinates,

        @Size(max = 2000)
        String description,

        @Valid
        EventOrganiserDetailsRequest eventOrganiserDetails
) {
}
