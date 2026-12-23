package com.pagirvu.dto.response;

public record VerifyEmailOtpResponse(
        String verifiedEmail,
        String verificationToken,
        String message
) {
}
