package com.pagirvu.service;

import com.pagirvu.dto.request.ForgotPasswordRequest;
import com.pagirvu.dto.request.ResetPasswordRequest;
import com.pagirvu.dto.response.PasswordResetActionResponse;
import org.springframework.stereotype.Service;

/**
 * Orchestrates password reset requests OUTSIDE an active database transaction
 * so outbound HTTPS email API calls never hold open a HikariCP connection.
 */
@Service
public class PasswordResetService {

    private final PasswordResetTokenService tokenService;
    private final PasswordResetEmailSender emailSender;

    public PasswordResetService(
            PasswordResetTokenService tokenService,
            PasswordResetEmailSender emailSender
    ) {
        this.tokenService = tokenService;
        this.emailSender = emailSender;
    }

    public PasswordResetActionResponse requestPasswordReset(ForgotPasswordRequest request) {
        PasswordResetTokenService.PendingResetEmail pending = tokenService.createResetToken(request.email());
        emailSender.sendPasswordResetEmail(
                pending.recipientEmail(),
                pending.recipientName(),
                pending.resetLink(),
                pending.expiresMinutes()
        );

        return new PasswordResetActionResponse(
                "Password reset link has been sent to your registered email address."
        );
    }

    public PasswordResetActionResponse resetPassword(ResetPasswordRequest request) {
        tokenService.completePasswordReset(request);
        return new PasswordResetActionResponse(
                "Your password has been reset successfully. You can now sign in with your new password."
        );
    }
}
