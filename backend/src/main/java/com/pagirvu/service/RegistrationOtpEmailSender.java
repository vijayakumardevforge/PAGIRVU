package com.pagirvu.service;

public interface RegistrationOtpEmailSender {

    void sendRegistrationVerificationOtp(
            String recipientEmail,
            String otpCode,
            long expiresMinutes
    );
}
