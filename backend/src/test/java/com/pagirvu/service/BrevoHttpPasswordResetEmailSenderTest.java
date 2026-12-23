package com.pagirvu.service;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

class BrevoHttpPasswordResetEmailSenderTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void buildsEscapedBrevoTransactionalPayloadWhenConfigured() {
        AtomicReference<String> capturedApiKey = new AtomicReference<>();
        AtomicReference<String> capturedBody = new AtomicReference<>();

        BrevoHttpPasswordResetEmailSender sender = new BrevoHttpPasswordResetEmailSender(
                "xkeysib-test-secret",
                "noreply@pagirvu.org",
                "Pagirvu Support",
                objectMapper,
                (apiKey, jsonBody) -> {
                    capturedApiKey.set(apiKey);
                    capturedBody.set(jsonBody);
                    return new BrevoHttpPasswordResetEmailSender.HttpSendResult(201, "{\"messageId\":\"123\"}");
                }
        );

        sender.sendPasswordResetEmail(
                "user@example.org",
                "<script>alert(1)</script> Ravi",
                "http://localhost:3000/reset-password?token=abc-123",
                15
        );

        assertThat(capturedApiKey.get()).isEqualTo("xkeysib-test-secret");
        JsonNode root = objectMapper.readTree(capturedBody.get());
        assertThat(root.get("sender").get("email").asString("")).isEqualTo("noreply@pagirvu.org");
        assertThat(root.get("to").get(0).get("email").asString("")).isEqualTo("user@example.org");
        assertThat(root.get("subject").asString("")).isEqualTo("Reset your Pagirvu password");
        assertThat(root.get("htmlContent").asString(""))
                .contains("http://localhost:3000/reset-password?token=abc-123")
                .contains("&lt;script&gt;alert(1)&lt;/script&gt; Ravi")
                .doesNotContain("<script>alert(1)</script>");
        assertThat(root.get("textContent").asString(""))
                .contains("http://localhost:3000/reset-password?token=abc-123");
    }

    @Test
    void skipsHttpCallWhenUnconfiguredAndHandlesTransportErrorsGracefully() {
        AtomicBoolean called = new AtomicBoolean(false);
        BrevoHttpPasswordResetEmailSender unconfigured = new BrevoHttpPasswordResetEmailSender(
                "",
                "",
                "Pagirvu Support",
                objectMapper,
                (apiKey, jsonBody) -> {
                    called.set(true);
                    return new BrevoHttpPasswordResetEmailSender.HttpSendResult(200, "{}");
                }
        );

        unconfigured.sendPasswordResetEmail("user@example.org", "Ravi", "http://localhost:3000/reset-password?token=x", 15);
        assertThat(called.get()).isFalse();

        BrevoHttpPasswordResetEmailSender failingTransport = new BrevoHttpPasswordResetEmailSender(
                "xkeysib-test-secret",
                "noreply@pagirvu.org",
                "Pagirvu Support",
                objectMapper,
                (apiKey, jsonBody) -> new BrevoHttpPasswordResetEmailSender.HttpSendResult(502, "Upstream error")
        );

        assertThatCode(() -> failingTransport.sendPasswordResetEmail(
                "user@example.org", "Ravi", "http://localhost:3000/reset-password?token=y", 15
        )).doesNotThrowAnyException();
    }
}
