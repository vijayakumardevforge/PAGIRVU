package com.pagirvu.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ConfirmReceiptRequest(
        @NotNull(message = "Received quantity is required")
        @Min(value = 0, message = "Received quantity cannot be negative")
        Integer quantityReceived,

        @Size(max = 1500)
        String conditionNote,

        Boolean discrepancyFlagged,

        @Size(max = 1500)
        String discrepancyResolutionNote
) {
}
