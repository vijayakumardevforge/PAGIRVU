package com.pagirvu.service;

import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

@Component
public class BrevoRegistrationOtpEmailSender implements RegistrationOtpEmailSender {

    private final BrevoTransactionalEmailClient emailClient;

    public BrevoRegistrationOtpEmailSender(BrevoTransactionalEmailClient emailClient) {
        this.emailClient = emailClient;
    }

    @Override
    public void sendRegistrationVerificationOtp(
            String recipientEmail,
            String otpCode,
            long expiresMinutes
    ) {
        String escapedOtp = HtmlUtils.htmlEscape(otpCode);
        String htmlContent = """
                <div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #E5E9E6;border-radius:10px;background:#FFFFFF;color:#182329;">
                  <p style="font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#126B43;margin:0 0 8px 0;">Pagirvu Resource Donation Platform</p>
                  <h2 style="margin:0 0 12px 0;font-size:20px;color:#182329;">Verify your registration email</h2>
                  <p style="font-size:14px;line-height:1.6;color:#46524E;">Use this 6-digit verification code on the Pagirvu registration form to confirm your email address. It expires in <strong>%d minutes</strong>.</p>
                  <div style="margin:22px 0;padding:16px 20px;background:#F2FAF5;border:1px solid #C6E6CC;border-radius:10px;text-align:center;">
                    <span style="font-size:28px;font-weight:700;letter-spacing:0.28em;color:#126B43;font-family:Consolas,Monaco,monospace;">%s</span>
                  </div>
                  <hr style="border:none;border-top:1px solid #E5E9E6;margin:20px 0;"/>
                  <p style="font-size:12px;color:#64716D;margin:0;">If you did not try to register on Pagirvu, you can safely ignore this email.</p>
                </div>
                """.formatted(expiresMinutes, escapedOtp);

        String textContent = "Your Pagirvu registration email verification code is: " + otpCode + "\n\n"
                + "Enter this code on the registration screen within " + expiresMinutes + " minutes.\n"
                + "If you did not request this code, you can ignore this email.";

        String fallbackLog = "registration email verification code for " + recipientEmail
                + " (expires in " + expiresMinutes + " min): " + otpCode;

        emailClient.sendEmail(
                recipientEmail,
                "Pagirvu Applicant",
                "Your Pagirvu email verification code: " + otpCode,
                htmlContent,
                textContent,
                fallbackLog
        );
    }
}
