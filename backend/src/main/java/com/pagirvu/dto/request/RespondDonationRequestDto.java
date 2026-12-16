package com.pagirvu.dto.request;

import jakarta.validation.constraints.Size;

public record RespondDonationRequestDto(
        @Size(max = 1500)
        String responseMessage,

        @Size(max = 150)
        String pickupContact
) {
}
