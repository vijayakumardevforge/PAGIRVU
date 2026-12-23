package com.pagirvu.service;

public interface PasswordResetEmailSender {

    void sendPasswordResetEmail(
            String recipientEmail,
            String recipientName,
            String resetLink,
            long expiresMinutes
    );
}
