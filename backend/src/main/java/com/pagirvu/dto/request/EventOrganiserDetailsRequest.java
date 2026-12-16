package com.pagirvu.dto.request;

import com.pagirvu.validation.ValidPhoneNumber;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.UUID;

public record EventOrganiserDetailsRequest(
        @NotBlank(message = "Event organiser full name is required")
        @Size(max = 150)
        String organizerName,

        @NotBlank(message = "Event organiser email is required")
        @Email(message = "Invalid event organiser email format")
        @Size(max = 180)
        String email,

        @NotBlank(message = "Event organiser mobile number is required")
        @ValidPhoneNumber
        String phoneNumber,

        @NotBlank(message = "Event name is required")
        @Size(max = 200)
        String eventName,

        @NotNull(message = "Event date is required")
        LocalDate eventDate,

        @NotBlank(message = "Event location is required")
        @Size(max = 500)
        String eventLocation,

        UUID districtId,
        String districtName
) {
}
