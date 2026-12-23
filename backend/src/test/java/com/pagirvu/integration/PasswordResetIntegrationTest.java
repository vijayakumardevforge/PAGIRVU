package com.pagirvu.integration;

import com.pagirvu.entity.PasswordResetToken;
import com.pagirvu.entity.User;
import com.pagirvu.enums.AuthProvider;
import com.pagirvu.enums.UserRole;
import com.pagirvu.repository.PasswordResetTokenRepository;
import com.pagirvu.service.PasswordResetEmailSender;
import com.pagirvu.util.HashUtil;
import com.pagirvu.util.IstClock;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import tools.jackson.databind.JsonNode;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class PasswordResetIntegrationTest extends BaseIntegrationTest {

    @MockitoBean
    private PasswordResetEmailSender passwordResetEmailSender;

    @Autowired
    private PasswordResetTokenRepository passwordResetTokenRepository;

    @Test
    void rejectsUnregisteredEmailWithoutSendingResetMail() throws Exception {
        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", "nobody@nonexistent.org"))))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("No Pagirvu account is registered")));

        verify(passwordResetEmailSender, never())
                .sendPasswordResetEmail(anyString(), anyString(), anyString(), anyLong());
    }

    @Test
    void resetsPasswordSingleUseRevokesSessionsAndEnforcesTwoPerDayLimit() throws Exception {
        String email = uniqueEmail("reset.local");
        JsonNode reg = registerRegularProvider(email, "Chennai", 13.0827, 80.2707);
        String oldRefreshToken = reg.get("refreshToken").asText();

        // 1. First request succeeds without mentioning daily limit
        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email.toUpperCase()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Password reset link has been sent to your registered email address."));

        // 2. Second request same IST day succeeds and issues a newer token without mentioning limit
        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Password reset link has been sent to your registered email address."));

        ArgumentCaptor<String> linkCaptor = ArgumentCaptor.forClass(String.class);
        verify(passwordResetEmailSender, times(2))
                .sendPasswordResetEmail(org.mockito.Mockito.eq(email), anyString(), linkCaptor.capture(), org.mockito.Mockito.eq(15L));

        String firstRawToken = extractTokenFromLink(linkCaptor.getAllValues().get(0));
        String secondRawToken = extractTokenFromLink(linkCaptor.getAllValues().get(1));
        assertThat(secondRawToken).isNotBlank().isNotEqualTo(firstRawToken);

        // Database stores SHA-256 hash only, never raw token; first token was invalidated
        PasswordResetToken firstStored = passwordResetTokenRepository.findByTokenHash(HashUtil.sha256Hex(firstRawToken))
                .orElseThrow();
        assertThat(firstStored.getUsedAt()).isNotNull();

        PasswordResetToken secondStored = passwordResetTokenRepository.findByTokenHash(HashUtil.sha256Hex(secondRawToken))
                .orElseThrow();
        assertThat(secondStored.getTokenHash()).isNotEqualTo(secondRawToken);
        assertThat(secondStored.getUsedAt()).isNull();

        // 3. Third request same IST day is blocked with 429 limit message
        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email))))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("come back tomorrow")));

        verify(passwordResetEmailSender, times(2))
                .sendPasswordResetEmail(anyString(), anyString(), anyString(), anyLong());

        // 4. Complete reset using latest (second) token
        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "token", secondRawToken,
                                "newPassword", "ResetNewPass@2026"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").isNotEmpty());

        // 5. Reusing same reset token is rejected
        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "token", secondRawToken,
                                "newPassword", "AnotherPass@2026"
                        ))))
                .andExpect(status().isBadRequest());

        // 6. Prior refresh token was revoked; old password fails; new password logs in
        mockMvc.perform(post("/api/v1/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("refreshToken", oldRefreshToken))))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "StrongPass@123"
                        ))))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "ResetNewPass@2026"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty());
    }

    @Test
    void rejectsExpiredTokenAndUpgradesGoogleOnlyUserToHybridOnReset() throws Exception {
        // Case A: Expired token rejected
        String expiredRaw = "expired-token-" + UUID.randomUUID();
        User expiredUser = new User();
        expiredUser.setFullName("Expired Reset User");
        expiredUser.setEmail(uniqueEmail("reset.expired"));
        expiredUser.setPhoneNumber("+919840077880");
        expiredUser.setPasswordHash("StrongPass@123");
        expiredUser.setAuthProvider(AuthProvider.LOCAL);
        expiredUser.setRole(UserRole.PROVIDER);
        expiredUser = userRepository.save(expiredUser);

        PasswordResetToken expired = new PasswordResetToken();
        expired.setUser(expiredUser);
        expired.setTokenHash(HashUtil.sha256Hex(expiredRaw));
        expired.setExpiresAt(IstClock.now().minusMinutes(5));
        passwordResetTokenRepository.save(expired);

        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "token", expiredRaw,
                                "newPassword", "HybridPass@2026"
                        ))))
                .andExpect(status().isBadRequest());

        // Case B: Valid reset link for GOOGLE-only user sets password and upgrades to HYBRID
        User googleUser = new User();
        googleUser.setFullName("Google Reset User");
        googleUser.setEmail(uniqueEmail("reset.google").replace("@pagirvu.demo", "@gmail.com"));
        googleUser.setPhoneNumber("+919840077889");
        googleUser.setPasswordHash(null);
        googleUser.setAuthProvider(AuthProvider.GOOGLE);
        googleUser.setGoogleSub("sub-reset-" + UUID.randomUUID());
        googleUser.setRole(UserRole.PROVIDER);
        googleUser = userRepository.save(googleUser);

        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", googleUser.getEmail()))))
                .andExpect(status().isOk());

        ArgumentCaptor<String> linkCaptor = ArgumentCaptor.forClass(String.class);
        verify(passwordResetEmailSender)
                .sendPasswordResetEmail(org.mockito.Mockito.eq(googleUser.getEmail()), anyString(), linkCaptor.capture(), anyLong());

        String validRaw = extractTokenFromLink(linkCaptor.getValue());

        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "token", validRaw,
                                "newPassword", "HybridPass@2026"
                        ))))
                .andExpect(status().isOk());

        User upgraded = userRepository.findById(googleUser.getId()).orElseThrow();
        assertThat(upgraded.getAuthProvider()).isEqualTo(AuthProvider.HYBRID);
        assertThat(upgraded.getPasswordHash()).startsWith("$2");

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", googleUser.getEmail(),
                                "password", "HybridPass@2026"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty());
    }

    private String extractTokenFromLink(String resetLink) {
        int idx = resetLink.indexOf("token=");
        assertThat(idx).isGreaterThan(0);
        return URLDecoder.decode(resetLink.substring(idx + "token=".length()), StandardCharsets.UTF_8);
    }
}
