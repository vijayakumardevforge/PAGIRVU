package com.pagirvu.integration;

import com.pagirvu.entity.User;
import com.pagirvu.enums.UserRole;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AuthAndDistrictIntegrationTest extends BaseIntegrationTest {

    @Test
    void returnsAll38TamilNaduDistrictsAlphabetically() throws Exception {
        MvcResult result = mockMvc.perform(get("/api/v1/districts"))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode array = objectMapper.readTree(result.getResponse().getContentAsString());
        assertThat(array.size()).isEqualTo(38);
        assertThat(array.get(0).get("districtName").asText()).isEqualTo("Ariyalur");
        assertThat(array.get(37).get("districtName").asText()).isEqualTo("Virudhunagar");
    }

    @Test
    void returnsServerTimeInIndianStandardTime() throws Exception {
        mockMvc.perform(get("/api/v1/public/time"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.timeZone").value("Asia/Kolkata"))
                .andExpect(jsonPath("$.offsetLabel").value("IST (UTC+05:30)"))
                .andExpect(jsonPath("$.isoIst").exists())
                .andExpect(jsonPath("$.epochMs").isNumber());

        mockMvc.perform(head("/api/v1/public/time"))
                .andExpect(status().isOk());
    }

    @Test
    void respondsOkToGetAndHeadRequestsOnLightweightHealthEndpoint() throws Exception {
        mockMvc.perform(get("/api/v1/public/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.service").value("pagirvu-backend"))
                .andExpect(jsonPath("$.timeZone").value("Asia/Kolkata"));

        mockMvc.perform(head("/api/v1/public/health"))
                .andExpect(status().isOk());
    }

    @Test
    void generatesOpenApiV3SpecificationPublicly() throws Exception {
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.openapi").exists())
                .andExpect(jsonPath("$.paths").exists());
    }

    @Test
    void registersRegularProviderWithBCryptHashAndRejectsDuplicateEmail() throws Exception {
        String email = uniqueEmail("provider");
        JsonNode reg = registerRegularProvider(email, "Chennai", 13.0827, 80.2707);

        assertThat(reg.get("accessToken").asText()).isNotBlank();
        assertThat(reg.get("user").get("role").asText()).isEqualTo("PROVIDER");
        assertThat(reg.get("user").has("passwordHash")).isFalse();

        User saved = userRepository.findByEmailIgnoreCase(email).orElseThrow();
        assertThat(saved.getPasswordHash()).startsWith("$2");
        assertThat(saved.getPasswordHash()).isNotEqualTo("StrongPass@123");
        assertThat(saved.getRole()).isEqualTo(UserRole.PROVIDER);

        // Duplicate email rejected with 409 Conflict
        Map<String, Object> dupBody = new LinkedHashMap<>();
        dupBody.put("fullName", "Duplicate Person");
        dupBody.put("email", email.toUpperCase());
        dupBody.put("phoneNumber", "+919840012345");
        dupBody.put("password", "StrongPass@123");
        dupBody.put("providerClassification", "REGULAR");
        dupBody.put("providerName", "Dup Kitchen");
        dupBody.put("registrationNumber", "REG-DUP");
        dupBody.put("contactEmail", email);
        dupBody.put("contactPhone", "+919840012345");
        dupBody.put("districtId", districtId("Chennai"));
        dupBody.put("address", "Anna Salai");

        mockMvc.perform(post("/api/v1/auth/register/provider")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dupBody)))
                .andExpect(status().isConflict());
    }

    @Test
    void registersEventBasedProviderWithoutOrganisationDetailsAsPending() throws Exception {
        String email = uniqueEmail("eventorg");
        Map<String, Object> eventDetails = new LinkedHashMap<>();
        eventDetails.put("organizerName", "Karthik Subramanian");
        eventDetails.put("email", email);
        eventDetails.put("phoneNumber", "+919894011223");
        eventDetails.put("eventName", "Family Wedding Reception");
        eventDetails.put("eventDate", LocalDate.now().plusDays(3).toString());
        eventDetails.put("eventLocation", "RS Puram Mandapam, Coimbatore");
        eventDetails.put("districtName", "Coimbatore");

        Map<String, Object> req = new LinkedHashMap<>();
        req.put("fullName", "Karthik Subramanian");
        req.put("email", email);
        req.put("phoneNumber", "+919894011223");
        req.put("password", "EventPass@123");
        req.put("providerClassification", "EVENT_BASED");
        req.put("eventOrganiserDetails", eventDetails);

        MvcResult result = mockMvc.perform(post("/api/v1/auth/register/provider")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.registrationNotice")
                        .value("Registration submitted successfully. Your identity documents are pending verification."))
                .andReturn();

        String accessToken = objectMapper.readTree(result.getResponse().getContentAsString()).get("accessToken").asText();

        mockMvc.perform(get("/api/v1/providers/me")
                        .header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.individualOrganizer").value(true))
                .andExpect(jsonPath("$.providerClassification").value("EVENT_BASED"))
                .andExpect(jsonPath("$.verificationStatus").value("PENDING"))
                .andExpect(jsonPath("$.registrationNumber").doesNotExist())
                .andExpect(jsonPath("$.eventOrganiserDetails.eventName").value("Family Wedding Reception"));
    }

    @Test
    void enforcesLoginRefreshLogoutJwtAndRolePermissions() throws Exception {
        String providerEmail = uniqueEmail("provauth");
        String ngoEmail = uniqueEmail("ngoauth");
        registerRegularProvider(providerEmail, "Chennai", 13.08, 80.27);
        registerNgo(ngoEmail, "Udhavum Trust", "Chennai", 13.06, 80.25);

        // Wrong password rejected with 401
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", providerEmail, "password", "WrongPass@123"))))
                .andExpect(status().isUnauthorized());

        // Valid login
        MvcResult loginRes = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", providerEmail, "password", "StrongPass@123"))))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode tokens = objectMapper.readTree(loginRes.getResponse().getContentAsString());
        String accessToken = tokens.get("accessToken").asText();
        String refreshToken = tokens.get("refreshToken").asText();

        // Protected /auth/me fails without token and succeeds with token
        mockMvc.perform(get("/api/v1/auth/me")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(providerEmail))
                .andExpect(jsonPath("$.role").value("PROVIDER"));

        // Provider cannot call ADMIN or NGO routes
        mockMvc.perform(get("/api/v1/admin/users").header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/ngos/me").header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isForbidden());

        // NGO cannot call PROVIDER routes
        String ngoToken = loginAndGetToken(ngoEmail, "StrongPass@123");
        mockMvc.perform(get("/api/v1/providers/me").header("Authorization", "Bearer " + ngoToken))
                .andExpect(status().isForbidden());

        // Refresh rotation succeeds once then old token is revoked after logout
        MvcResult refreshRes = mockMvc.perform(post("/api/v1/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("refreshToken", refreshToken))))
                .andExpect(status().isOk())
                .andReturn();
        String rotatedRefresh = objectMapper.readTree(refreshRes.getResponse().getContentAsString())
                .get("refreshToken").asText();

        // Logout revokes rotated token
        mockMvc.perform(post("/api/v1/auth/logout")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("refreshToken", rotatedRefresh))))
                .andExpect(status().isNoContent());

        mockMvc.perform(post("/api/v1/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("refreshToken", rotatedRefresh))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void normalizesMixedCaseEmailAndServesPublicSummaryAndPendingWorkspaceSync() throws Exception {
        String baseEmail = uniqueEmail("MixedCaseUser");
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("fullName", "Case Test Provider");
        body.put("email", baseEmail.toUpperCase());
        body.put("phoneNumber", "+919840099988");
        body.put("password", "StrongPass@123");
        body.put("providerClassification", "REGULAR");
        body.put("providerName", "Tenkasi Community Kitchen");
        body.put("registrationNumber", "REG-TKS-1001");
        body.put("contactEmail", baseEmail.toLowerCase());
        body.put("contactPhone", "+919840099988");
        body.put("districtName", "tenkasi");
        body.put("address", "12 Main Road, Tenkasi");

        MvcResult regResult = mockMvc.perform(post("/api/v1/auth/register/provider")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.email").value(baseEmail.toLowerCase()))
                .andReturn();

        String regToken = objectMapper.readTree(regResult.getResponse().getContentAsString()).get("accessToken").asText();

        // Exact-index login works regardless of uppercase input
        MvcResult loginResult = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", baseEmail.toUpperCase(),
                                "password", "StrongPass@123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value(baseEmail.toLowerCase()))
                .andExpect(jsonPath("$.user.phoneNumber").value("+919840099988"))
                .andReturn();
        assertThat(objectMapper.readTree(loginResult.getResponse().getContentAsString()).get("accessToken").asText())
                .isNotBlank();

        // Pending workspace sync succeeds immediately with currentUser & organisation
        mockMvc.perform(get("/api/v1/workspace/sync")
                        .header("Authorization", "Bearer " + regToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.currentUser.email").value(baseEmail.toLowerCase()))
                .andExpect(jsonPath("$.providers[0].providerName").value("Tenkasi Community Kitchen"))
                .andExpect(jsonPath("$.providers[0].district.districtName").value("Tenkasi"));

        // Single-roundtrip public summary endpoint returns valid aggregate counts
        mockMvc.perform(get("/api/v1/public/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verifiedProvidersCount").isNumber())
                .andExpect(jsonPath("$.verifiedNgosCount").isNumber())
                .andExpect(jsonPath("$.totalFoodServingsShared").isNumber())
                .andExpect(jsonPath("$.totalGoodsUnitsDonated").isNumber())
                .andExpect(jsonPath("$.confirmedMoneyTotal").isNumber());
    }
}
