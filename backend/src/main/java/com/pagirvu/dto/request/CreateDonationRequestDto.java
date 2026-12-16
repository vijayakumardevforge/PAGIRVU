package com.pagirvu.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record CreateDonationRequestDto(
        @NotNull(message = "Requested quantity is required")
        @Min(value = 1, message = "Requested quantity must be at least 1")
        Integer requestedQuantity,

        @Size(max = 30)
        String quantityUnit,

        @Size(max = 1500)
        String requestMessage,

        UUID requirementId
) {
    public CreateDonationRequestDto(Integer requestedQuantity, String quantityUnit, String requestMessage) {
        this(requestedQuantity, quantityUnit, requestMessage, null);
    }
}
