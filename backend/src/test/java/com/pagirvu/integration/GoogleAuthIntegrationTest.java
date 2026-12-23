package com.pagirvu.integration;

import com.pagirvu.entity.User;
import com.pagirvu.enums.AuthProvider;
import com.pagirvu.enums.UserRole;
import com.pagirvu.security.GoogleTokenVerifier;
import com.pagirvu.security.VerifiedGoogleUser;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MvcResult;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class GoogleAuthIntegrationTest extends BaseIntegrationTest {

    @MockitoBean
    private GoogleTokenVerifier googleTokenVerifier;

    @BeforeEach
    void configureMockGoogleVerifier() {
        when(googleTokenVerifier.isConfigured()).thenReturn(true);
        when(googleTokenVerifier.getClientId()).thenReturn("test-google-client-id.apps.googleusercontent.com");
    }

    @Test
    void exposesPublicGoogleAuthConfigurationWithoutAuthentication() throws Exception {
        mockMvc.perform(get("/api/v1/public/auth-config"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.googleLoginEnabled").value(true))
                .andExpect(jsonPath("$.googleClientId").value("test-google-client-id.apps.googleusercontent.com"));
    }

    @Test
    void returnsRegistrationPrefillForUnknownGoogleUserAndCompletesPasswordlessProviderSignup() throws Exception {
        String gmail = uniqueEmail("google.provider").replace("@pagirvu.demo", "@gmail.com");
        String token = "id-token-" + UUID.randomUUID();
        String googleSub = "google-sub-" + UUID.randomUUID();

        when(googleTokenVerifier.verifyIdToken(token))
                .thenReturn(new VerifiedGoogleUser(googleSub, gmail, true, "Meena Sundaram", null));

        // 1. Unknown Google user gets prefill instead of phantom user creation
        mockMvc.perform(post("/api/v1/auth/google")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("idToken", token))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authenticated").value(false))
                .andExpect(jsonPath("$.auth").isEmpty())
                .andExpect(jsonPath("$.googlePrefill.email").value(gmail))
                .andExpect(jsonPath("$.googlePrefill.fullName").value("Meena Sundaram"));

        assertThat(userRepository.existsByEmail(gmail)).isFalse();

        // 2. Complete Provider registration using googleIdToken WITHOUT password
        Map<String, Object> regBody = new LinkedHashMap<>();
        regBody.put("fullName", "Meena Sundaram");
        regBody.put("email", gmail);
        regBody.put("phoneNumber", "+919840011223");
        regBody.put("googleIdToken", token);
        regBody.put("providerClassification", "REGULAR");
        regBody.put("offersFood", true);
        regBody.put("offersGoods", false);
        regBody.put("providerName", "Meena Community Kitchen");
        regBody.put("registrationNumber", "TN-GOOG-001");
        regBody.put("contactEmail", gmail);
        regBody.put("contactPhone", "+919840011223");
        regBody.put("districtId", districtId("Chennai"));
        regBody.put("address", "Velachery Main Road, Chennai 600042");

        mockMvc.perform(post("/api/v1/auth/register/provider")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(regBody)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.user.email").value(gmail))
                .andExpect(jsonPath("$.user.role").value("PROVIDER"));

        User saved = userRepository.findByEmail(gmail).orElseThrow();
        assertThat(saved.getAuthProvider()).isEqualTo(AuthProvider.GOOGLE);
        assertThat(saved.getGoogleSub()).isEqualTo(googleSub);
        assertThat(saved.getPasswordHash()).isNull();

        // 3. Passwordless Google user gets a clean 401 prompt if they try password login
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", gmail,
                                "password", "WrongOrMissing123"
                        ))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("Google Sign-In")));

        // 4. Subsequent Google Sign-In logs directly in and grants Bearer access to /auth/me
        MvcResult loginRes = mockMvc.perform(post("/api/v1/auth/google")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("idToken", token))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authenticated").value(true))
                .andExpect(jsonPath("$.auth.accessToken").isNotEmpty())
                .andReturn();

        String accessToken = objectMapper.readTree(loginRes.getResponse().getContentAsString())
                .get("auth").get("accessToken").asText();

        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(gmail));
    }

    @Test
    void supportsDualLoginForHybridNgoAndUpgradesExistingLocalUserOnGoogleLogin() throws Exception {
        // Part A: Register NGO with BOTH Google ID token AND password -> HYBRID
        String ngoEmail = uniqueEmail("hybrid.ngo").replace("@pagirvu.demo", "@gmail.com");
        String ngoToken = "id-token-ngo-" + UUID.randomUUID();
        String ngoSub = "sub-ngo-" + UUID.randomUUID();
        when(googleTokenVerifier.verifyIdToken(ngoToken))
                .thenReturn(new VerifiedGoogleUser(ngoSub, ngoEmail, true, "Arun Karthik", null));

        Map<String, Object> ngoBody = new LinkedHashMap<>();
        ngoBody.put("fullName", "Arun Karthik");
        ngoBody.put("email", ngoEmail);
        ngoBody.put("phoneNumber", "+919840099887");
        ngoBody.put("password", "HybridPass@123");
        ngoBody.put("googleIdToken", ngoToken);
        ngoBody.put("trustName", "Arun Seva Trust");
        ngoBody.put("contactPerson", "Arun Karthik");
        ngoBody.put("contactEmail", ngoEmail);
        ngoBody.put("contactPhone", "+919840099887");
        ngoBody.put("districtId", districtId("Tenkasi"));
        ngoBody.put("address", "Tenkasi Main Road, Tenkasi 627811");
        ngoBody.put("registrationDetails", "TN-TENKASI-TRUST-2026");

        mockMvc.perform(post("/api/v1/auth/register/ngo")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(ngoBody)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role").value(UserRole.NGO.name()));

        User hybridNgo = userRepository.findByEmail(ngoEmail).orElseThrow();
        assertThat(hybridNgo.getAuthProvider()).isEqualTo(AuthProvider.HYBRID);
        assertThat(hybridNgo.getPasswordHash()).startsWith("$2");

        // Both Google and Password logins work for HYBRID NGO
        mockMvc.perform(post("/api/v1/auth/google")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("idToken", ngoToken))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authenticated").value(true));

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", ngoEmail,
                                "password", "HybridPass@123"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty());

        // Part B: Existing LOCAL user logs in with Google -> links googleSub, becomes HYBRID, keeps password
        String localEmail = uniqueEmail("local.user").replace("@pagirvu.demo", "@gmail.com");
        registerRegularProvider(localEmail, "Chennai", 13.0827, 80.2707);

        User beforeLink = userRepository.findByEmail(localEmail).orElseThrow();
        assertThat(beforeLink.getAuthProvider()).isEqualTo(AuthProvider.LOCAL);

        String linkToken = "id-token-link-" + UUID.randomUUID();
        String linkSub = "sub-link-" + UUID.randomUUID();
        when(googleTokenVerifier.verifyIdToken(linkToken))
                .thenReturn(new VerifiedGoogleUser(linkSub, localEmail, true, "Senthil Nathan", null));

        mockMvc.perform(post("/api/v1/auth/google")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("idToken", linkToken))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authenticated").value(true))
                .andExpect(jsonPath("$.auth.user.email").value(localEmail));

        User afterLink = userRepository.findByEmail(localEmail).orElseThrow();
        assertThat(afterLink.getAuthProvider()).isEqualTo(AuthProvider.HYBRID);
        assertThat(afterLink.getGoogleSub()).isEqualTo(linkSub);

        // Original Email + Password login STILL works
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", localEmail,
                                "password", "StrongPass@123"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty());

        // Different Google subject attempting to hijack same email -> 409 Conflict
        String hijackerToken = "id-token-hijack-" + UUID.randomUUID();
        when(googleTokenVerifier.verifyIdToken(hijackerToken))
                .thenReturn(new VerifiedGoogleUser("different-sub-999", localEmail, true, "Impostor", null));

        mockMvc.perform(post("/api/v1/auth/google")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("idToken", hijackerToken))))
                .andExpect(status().isConflict());
    }

    @Test
    void enforcesGoogleEmailMatchAndMandatoryPasswordWhenGoogleTokenAbsent() throws Exception {
        String gmail = uniqueEmail("mismatch").replace("@pagirvu.demo", "@gmail.com");
        String otherEmail = uniqueEmail("other").replace("@pagirvu.demo", "@gmail.com");
        String token = "id-token-mismatch-" + UUID.randomUUID();

        when(googleTokenVerifier.verifyIdToken(token))
                .thenReturn(new VerifiedGoogleUser("sub-mismatch", gmail, true, "Mismatch User", null));

        Map<String, Object> mismatchBody = new LinkedHashMap<>();
        mismatchBody.put("fullName", "Mismatch User");
        mismatchBody.put("email", otherEmail);
        mismatchBody.put("phoneNumber", "+919840033445");
        mismatchBody.put("googleIdToken", token);
        mismatchBody.put("providerClassification", "REGULAR");
        mismatchBody.put("providerName", "Mismatch Kitchen");
        mismatchBody.put("registrationNumber", "TN-MIS-001");
        mismatchBody.put("contactEmail", otherEmail);
        mismatchBody.put("contactPhone", "+919840033445");
        mismatchBody.put("districtId", districtId("Chennai"));
        mismatchBody.put("address", "T Nagar, Chennai 600017");

        mockMvc.perform(post("/api/v1/auth/register/provider")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(mismatchBody)))
                .andExpect(status().isBadRequest());

        // Missing password AND missing googleIdToken -> 400 Bad Request
        Map<String, Object> missingPasswordBody = new LinkedHashMap<>();
        missingPasswordBody.put("fullName", "No Pass User");
        missingPasswordBody.put("email", uniqueEmail("nopass"));
        missingPasswordBody.put("phoneNumber", "+919840055667");
        missingPasswordBody.put("providerClassification", "REGULAR");
        missingPasswordBody.put("providerName", "No Pass Kitchen");
        missingPasswordBody.put("registrationNumber", "TN-NP-001");
        missingPasswordBody.put("contactEmail", uniqueEmail("nopass"));
        missingPasswordBody.put("contactPhone", "+919840055667");
        missingPasswordBody.put("districtId", districtId("Chennai"));
        missingPasswordBody.put("address", "Adyar, Chennai 600020");

        mockMvc.perform(post("/api/v1/auth/register/provider")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(missingPasswordBody)))
                .andExpect(status().isBadRequest());
    }
}
