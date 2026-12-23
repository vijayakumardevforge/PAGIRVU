package com.pagirvu.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.util.HtmlUtils;
import tools.jackson.databind.ObjectMapper;

/**
 * Formats and dispatches Password Reset emails using the shared Brevo transactional email client.
 */
@Component
public class BrevoHttpPasswordResetEmailSender implements PasswordResetEmailSender {

    private final BrevoTransactionalEmailClient emailClient;

    @Autowired
    public BrevoHttpPasswordResetEmailSender(BrevoTransactionalEmailClient emailClient) {
        this.emailClient = emailClient;
    }

    BrevoHttpPasswordResetEmailSender(
            String brevoApiKey,
            String fromEmail,
            String fromName,
            ObjectMapper objectMapper,
            EmailHttpTransport httpTransport
    ) {
        this(new BrevoTransactionalEmailClient(
                brevoApiKey,
                fromEmail,
                fromName,
                objectMapper,
                (apiKey, jsonBody) -> {
                    HttpSendResult res = httpTransport.send(apiKey, jsonBody);
                    return new BrevoTransactionalEmailClient.HttpSendResult(res.statusCode(), res.body());
                }
        ));
    }

    @Override
    public void sendPasswordResetEmail(
            String recipientEmail,
            String recipientName,
            String resetLink,
            long expiresMinutes
    ) {
        String safeDisplayName = StringUtils.hasText(recipientName) ? recipientName.trim() : "Pagirvu User";
        String escapedName = HtmlUtils.htmlEscape(safeDisplayName);
        String escapedLink = HtmlUtils.htmlEscape(resetLink);

        String htmlContent = """
                <div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #E5E9E6;border-radius:10px;background:#FFFFFF;color:#182329;">
                  <p style="font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#126B43;margin:0 0 8px 0;">Pagirvu Resource Donation Platform</p>
                  <h2 style="margin:0 0 12px 0;font-size:20px;color:#182329;">Reset your password</h2>
                  <p style="font-size:14px;line-height:1.6;color:#46524E;">Hello %s,</p>
                  <p style="font-size:14px;line-height:1.6;color:#46524E;">We received a request to reset the password for your Pagirvu account. Click the button below to choose a new password. This link expires in <strong>%d minutes</strong>.</p>
                  <p style="margin:24px 0;">
                    <a href="%s" style="display:inline-block;background:#126B43;color:#FFFFFF;text-decoration:none;font-weight:600;font-size:14px;padding:12px 22px;border-radius:8px;">Reset Password</a>
                  </p>
                  <p style="font-size:12px;line-height:1.5;color:#64716D;">If the button doesn't work, paste this link into Chrome:<br/><a href="%s" style="color:#126B43;word-break:break-all;">%s</a></p>
                  <hr style="border:none;border-top:1px solid #E5E9E6;margin:20px 0;"/>
                  <p style="font-size:12px;color:#64716D;margin:0;">If you did not request this reset, you can safely ignore this email — your password will stay unchanged.</p>
                </div>
                """.formatted(escapedName, expiresMinutes, escapedLink, escapedLink, escapedLink);

        String textContent = "Hello " + safeDisplayName + ",\n\n"
                + "We received a request to reset your Pagirvu password.\n"
                + "Open this link within " + expiresMinutes + " minutes to set a new password:\n"
                + resetLink + "\n\n"
                + "If you did not request this reset, you can safely ignore this email.";

        String fallbackLog = "password reset link for " + recipientEmail
                + " (expires in " + expiresMinutes + " min): " + resetLink;

        emailClient.sendEmail(
                recipientEmail,
                safeDisplayName,
                "Reset your Pagirvu password",
                htmlContent,
                textContent,
                fallbackLog
        );
    }

    @FunctionalInterface
    interface EmailHttpTransport {
        HttpSendResult send(String apiKey, String jsonBody) throws Exception;
    }

    record HttpSendResult(int statusCode, String body) {
    }
}
