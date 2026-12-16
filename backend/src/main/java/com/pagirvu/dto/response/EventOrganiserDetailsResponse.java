package com.pagirvu.dto.response;

import java.time.LocalDate;
import java.util.UUID;

public record EventOrganiserDetailsResponse(
        UUID id,
        String organizerName,
        String email,
        String phoneNumber,
        String eventName,
        LocalDate eventDate,
        String eventLocation,
        DistrictResponse district
) {
}
