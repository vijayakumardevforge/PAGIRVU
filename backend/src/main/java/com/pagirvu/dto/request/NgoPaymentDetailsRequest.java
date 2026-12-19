package com.pagirvu.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record NgoPaymentDetailsRequest(
        @NotBlank(message = "Bank name is required")
        @Size(max = 150)
        String bankName,

        @NotBlank(message = "Branch name is required")
        @Size(max = 150)
        String branchName,

        @NotBlank(message = "Account holder name is required")
        @Size(max = 150)
        String accountHolderName,

        @NotBlank(message = "Account number is required")
        @Pattern(regexp = "^[0-9]{6,22}$", message = "Account number must contain 6 to 22 digits")
        String accountNumber,

        @NotBlank(message = "IFSC code is required")
        @Pattern(regexp = "^[A-Za-z]{4}0[A-Za-z0-9]{6}$", message = "Invalid IFSC code format")
        String ifscCode,

        @NotBlank(message = "UPI ID is required")
        @Pattern(regexp = "^[A-Za-z0-9._-]{2,100}@[A-Za-z0-9]{2,50}$", message = "Invalid UPI ID format")
        String upiId,

        @NotBlank(message = "Preferred donation payment instructions are required")
        @Size(max = 2000)
        String paymentInstructions
) {
}
