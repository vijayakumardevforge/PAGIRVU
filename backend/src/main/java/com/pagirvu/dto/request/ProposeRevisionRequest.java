package com.pagirvu.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ProposeRevisionRequest(
        @NotNull(message = "Revised quantity is required")
        @Min(value = 1, message = "Revised quantity must be at least 1")
        Integer revisedQuantity,

        @Size(max = 1500)
        String responseMessage
) {
}
