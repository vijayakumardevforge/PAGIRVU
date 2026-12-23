package com.pagirvu.service;

import com.pagirvu.dto.request.SendEmailOtpRequest;
import com.pagirvu.dto.request.VerifyEmailOtpRequest;
import com.pagirvu.dto.response.PasswordResetActionResponse;
import com.pagirvu.dto.response.VerifyEmailOtpResponse;
import org.springframework.stereotype.Service;

/**
 * Orchestrates registration email OTP dispatch OUTSIDE any active database transaction
 * so outbound HTTPS Brevo calls never hold HikariCP connections open.
 */
@Service
public class RegistrationEmailOtpService {

    private final EmailVerificationOtpTokenService otpTokenService;
    private final RegistrationOtpEmailSender otpEmailSender;

    public RegistrationEmailOtpService(
            EmailVerificationOtpTokenService otpTokenService,
            RegistrationOtpEmailSender otpEmailSender
    ) {
        this.otpTokenService = otpTokenService;
        this.otpEmailSender = otpEmailSender;
    }

    public PasswordResetActionResponse sendVerificationOtp(SendEmailOtpRequest request) {
        EmailVerificationOtpTokenService.PendingOtpEmail pending = otpTokenService.createOtp(request.email());
        otpEmailSender.sendRegistrationVerificationOtp(
                pending.recipientEmail(),
                pending.otpCode(),
                pending.expiresMinutes()
        );
        return new PasswordResetActionResponse(
                "A 6-digit verification code has been sent to " + pending.recipientEmail() + "."
        );
    }

    public VerifyEmailOtpResponse verifyRegistrationOtp(VerifyEmailOtpRequest request) {
        return otpTokenService.verifyOtp(request);
    }
}
