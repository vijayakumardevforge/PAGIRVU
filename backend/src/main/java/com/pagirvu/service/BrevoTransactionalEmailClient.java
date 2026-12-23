package com.pagirvu.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Shared transactional email dispatcher via Brevo's HTTPS API (port 443),
 * with a safe local log fallback when BREVO_API_KEY / MAIL_FROM_EMAIL are not configured.
 */
@Component
public class BrevoTransactionalEmailClient {

    private static final Logger log = LoggerFactory.getLogger(BrevoTransactionalEmailClient.class);
    private static final URI BREVO_EMAIL_URI = URI.create("https://api.brevo.com/v3/smtp/email");

    private final String brevoApiKey;
    private final String fromEmail;
    private final String fromName;
    private final ObjectMapper objectMapper;
    private final EmailHttpTransport httpTransport;

    @Autowired
    public BrevoTransactionalEmailClient(
            @Value("${app.mail.brevo-api-key:}") String brevoApiKey,
            @Value("${app.mail.from-email:}") String fromEmail,
            @Value("${app.mail.from-name:Pagirvu Support}") String fromName,
            ObjectMapper objectMapper
    ) {
        this(brevoApiKey, fromEmail, fromName, objectMapper, defaultTransport());
    }

    BrevoTransactionalEmailClient(
            String brevoApiKey,
            String fromEmail,
            String fromName,
            ObjectMapper objectMapper,
            EmailHttpTransport httpTransport
    ) {
        this.brevoApiKey = brevoApiKey == null ? "" : brevoApiKey.trim();
        this.fromEmail = fromEmail == null ? "" : fromEmail.trim();
        this.fromName = StringUtils.hasText(fromName) ? fromName.trim() : "Pagirvu Support";
        this.objectMapper = objectMapper;
        this.httpTransport = httpTransport;
    }

    private static EmailHttpTransport defaultTransport() {
        HttpClient client = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();
        return (apiKey, jsonBody) -> {
            HttpRequest request = HttpRequest.newBuilder(BREVO_EMAIL_URI)
                    .timeout(Duration.ofSeconds(8))
                    .header("accept", "application/json")
                    .header("content-type", "application/json")
                    .header("api-key", apiKey)
                    .POST(HttpRequest.BodyPublishers.ofString(jsonBody, StandardCharsets.UTF_8))
                    .build();
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            return new HttpSendResult(response.statusCode(), response.body());
        };
    }

    public boolean isConfigured() {
        return StringUtils.hasText(brevoApiKey) && StringUtils.hasText(fromEmail);
    }

    public void sendEmail(
            String recipientEmail,
            String recipientName,
            String subject,
            String htmlContent,
            String textContent,
            String unconfiguredFallbackLog
    ) {
        if (!isConfigured()) {
            log.warn("BREVO_API_KEY / MAIL_FROM_EMAIL not configured; {}", unconfiguredFallbackLog);
            return;
        }

        String safeName = StringUtils.hasText(recipientName) ? recipientName.trim() : "Pagirvu User";
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("sender", Map.of("name", fromName, "email", fromEmail));
        payload.put("to", List.of(Map.of("email", recipientEmail, "name", safeName)));
        payload.put("subject", subject);
        payload.put("htmlContent", htmlContent);
        payload.put("textContent", textContent);

        try {
            String jsonBody = objectMapper.writeValueAsString(payload);
            HttpSendResult result = httpTransport.send(brevoApiKey, jsonBody);
            if (result.statusCode() >= 400) {
                log.error(
                        "Failed to deliver '{}' email via Brevo for {} (HTTP {}): {}",
                        subject,
                        recipientEmail,
                        result.statusCode(),
                        result.body()
                );
            } else {
                log.info("Dispatched '{}' email via Brevo to {} (HTTP {})", subject, recipientEmail, result.statusCode());
            }
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            log.error("Interrupted while sending '{}' email to {}", subject, recipientEmail);
        } catch (Exception ex) {
            log.error("Unexpected error delivering '{}' email to {}: {}", subject, recipientEmail, ex.getMessage());
        }
    }

    @FunctionalInterface
    interface EmailHttpTransport {
        HttpSendResult send(String apiKey, String jsonBody) throws Exception;
    }

    record HttpSendResult(int statusCode, String body) {
    }
}
