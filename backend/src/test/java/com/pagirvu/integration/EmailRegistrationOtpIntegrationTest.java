package com.pagirvu.integration;

import com.pagirvu.security.GoogleTokenVerifier;
import com.pagirvu.security.VerifiedGoogleUser;
import com.pagirvu.service.RegistrationOtpEmailSender;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MvcResult;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@TestPropertySource(properties = "app.mail.require-email-verification-on-register=true")
class EmailRegistrationOtpIntegrationTest extends BaseIntegrationTest {

    @MockitoBean
    private RegistrationOtpEmailSender registrationOtpEmailSender;

    @MockitoBean
    private GoogleTokenVerifier googleTokenVerifier;

    @Test
    void enforcesOtpOnEmailPasswordSignupThenAllowsNormalLoginWithoutOtp() throws Exception {
        String email = uniqueEmail("otp.provider");

        // 1. Direct email+password signup without verification token is rejected
        Map<String, Object> regBody = new LinkedHashMap<>();
        regBody.put("fullName", "Karthik Vel");
        regBody.put("email", email);
        regBody.put("phoneNumber", "+919840066554");
        regBody.put("password", "StrongPass@123");
        regBody.put("providerClassification", "REGULAR");
        regBody.put("providerName", "Karthik Catering");
        regBody.put("registrationNumber", "TN-OTP-001");
        regBody.put("contactEmail", email);
        regBody.put("contactPhone", "+919840066554");
        regBody.put("districtId", districtId("Chennai"));
        regBody.put("address", "12 Anna Salai, Chennai 600002");

        mockMvc.perform(post("/api/v1/auth/register/provider")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(regBody)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("verify your Login Email")));

        // 2. Send 6-digit OTP
        mockMvc.perform(post("/api/v1/auth/register/send-email-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email.toUpperCase()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").isNotEmpty());

        ArgumentCaptor<String> otpCaptor = ArgumentCaptor.forClass(String.class);
        verify(registrationOtpEmailSender, times(1))
                .sendRegistrationVerificationOtp(eq(email), otpCaptor.capture(), eq(10L));
        String sentOtp = otpCaptor.getValue();
        assertThat(sentOtp).matches("^[0-9]{6}$");

        // 3. Verify wrong OTP increments attempts cleanly and is rejected
        String wrongOtp = sentOtp.equals("000000") ? "111111" : "000000";
        mockMvc.perform(post("/api/v1/auth/register/verify-email-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "otpCode", wrongOtp
                        ))))
                .andExpect(status().isBadRequest());

        // 4. Verify right OTP issues proof token
        MvcResult verifyRes = mockMvc.perform(post("/api/v1/auth/register/verify-email-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "otpCode", sentOtp
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verifiedEmail").value(email))
                .andExpect(jsonPath("$.verificationToken").isNotEmpty())
                .andReturn();

        String verificationToken = objectMapper.readTree(verifyRes.getResponse().getContentAsString())
                .get("verificationToken").asText();

        // 5. Email swap attempt with someone else's token fails
        Map<String, Object> swappedBody = new LinkedHashMap<>(regBody);
        swappedBody.put("email", uniqueEmail("swapped"));
        swappedBody.put("emailVerificationToken", verificationToken);
        mockMvc.perform(post("/api/v1/auth/register/provider")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(swappedBody)))
                .andExpect(status().isBadRequest());

        // 6. Real registration with matching proof token succeeds
        regBody.put("emailVerificationToken", verificationToken);
        mockMvc.perform(post("/api/v1/auth/register/provider")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(regBody)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.accessToken").isNotEmpty());

        assertThat(userRepository.findByEmail(email).orElseThrow().isEmailVerified()).isTrue();

        // 7. Future password login requires NO OTP
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "StrongPass@123"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty());

        // 8. Sending OTP to an already-registered email returns 409 Conflict
        mockMvc.perform(post("/api/v1/auth/register/send-email-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email))))
                .andExpect(status().isConflict());
    }

    @Test
    void skipsEmailOtpWhenSigningUpWithVerifiedGoogleAccountAndLocksOutFiveBadGuesses() throws Exception {
        // Part A: Google Sign-Up requires NO email OTP even when OTP enforcement is active
        String gmail = uniqueEmail("google.nootp").replace("@pagirvu.demo", "@gmail.com");
        String googleToken = "google-tok-" + UUID.randomUUID();
        when(googleTokenVerifier.verifyIdToken(googleToken))
                .thenReturn(new VerifiedGoogleUser("sub-nootp-" + UUID.randomUUID(), gmail, true, "Lakshmi Rao", null));

        Map<String, Object> ngoBody = new LinkedHashMap<>();
        ngoBody.put("fullName", "Lakshmi Rao");
        ngoBody.put("email", gmail);
        ngoBody.put("phoneNumber", "+919840033221");
        ngoBody.put("googleIdToken", googleToken);
        ngoBody.put("trustName", "Lakshmi Welfare Trust");
        ngoBody.put("contactPerson", "Lakshmi Rao");
        ngoBody.put("contactEmail", gmail);
        ngoBody.put("contactPhone", "+919840033221");
        ngoBody.put("districtId", districtId("Tenkasi"));
        ngoBody.put("address", "Tenkasi Road, Tenkasi 627811");
        ngoBody.put("registrationDetails", "TN-TENKASI-2026-09");

        mockMvc.perform(post("/api/v1/auth/register/ngo")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(ngoBody)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.accessToken").isNotEmpty());

        verify(registrationOtpEmailSender, never())
                .sendRegistrationVerificationOtp(anyString(), anyString(), anyLong());

        // Part B: 5 wrong OTP guesses lock out the challenge cleanly (noRollbackFor commits attemptCount!)
        String lockEmail = uniqueEmail("otp.lockout");
        mockMvc.perform(post("/api/v1/auth/register/send-email-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", lockEmail))))
                .andExpect(status().isOk());

        ArgumentCaptor<String> codeCaptor = ArgumentCaptor.forClass(String.class);
        verify(registrationOtpEmailSender)
                .sendRegistrationVerificationOtp(eq(lockEmail), codeCaptor.capture(), eq(10L));
        String wrongCode = codeCaptor.getValue().equals("000000") ? "111111" : "000000";

        for (int i = 1; i <= 4; i++) {
            mockMvc.perform(post("/api/v1/auth/register/verify-email-otp")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of(
                                    "email", lockEmail,
                                    "otpCode", wrongCode
                            ))))
                    .andExpect(status().isBadRequest());
        }

        mockMvc.perform(post("/api/v1/auth/register/verify-email-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", lockEmail,
                                "otpCode", wrongCode
                        ))))
                .andExpect(status().isTooManyRequests());

        // Even right code fails after lockout until requesting a new OTP
        mockMvc.perform(post("/api/v1/auth/register/verify-email-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", lockEmail,
                                "otpCode", codeCaptor.getValue()
                        ))))
                .andExpect(status().isBadRequest());
    }
}
