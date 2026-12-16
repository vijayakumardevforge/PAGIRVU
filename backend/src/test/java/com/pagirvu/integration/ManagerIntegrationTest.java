package com.pagirvu.integration;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;

import java.util.Base64;
import java.util.Map;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class ManagerIntegrationTest extends BaseIntegrationTest {

    private static final byte[] PNG_BYTES = Base64.getDecoder().decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
    );

    @Test
    void managerProvisionsAdminsUpdatesStatusAndEnforcesPrivateDocumentRestrictions() throws Exception {
        String managerToken = loginAndGetToken("manager.test@pagirvu.demo", "ManagerTest@2026");

        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("MANAGER_OWNER"));

        // Non-managers cannot access /api/v1/manager/**
        String existingAdminToken = adminToken();
        mockMvc.perform(get("/api/v1/manager/admins")
                        .header("Authorization", "Bearer " + existingAdminToken))
                .andExpect(status().isForbidden());

        // Manager creates a new ADMIN account
        String createdAdminEmail = uniqueEmail("managed_admin");
        MvcResult createRes = mockMvc.perform(post("/api/v1/manager/admins")
                        .header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Meenakshi Sundaram",
                                "email", createdAdminEmail,
                                "phoneNumber", "+919840099887",
                                "password", "AdminOps@2026"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("ADMIN"))
                .andExpect(jsonPath("$.accountStatus").value("ACTIVE"))
                .andReturn();

        String newAdminId = objectMapper.readTree(createRes.getResponse().getContentAsString()).get("id").asText();

        // New Admin can log in with the provisioned password
        String newAdminToken = loginAndGetToken(createdAdminEmail, "AdminOps@2026");
        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + newAdminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(createdAdminEmail));

        // Manager edits the Admin account
        mockMvc.perform(put("/api/v1/manager/admins/" + newAdminId)
                        .header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Meenakshi S.",
                                "phoneNumber", "+919840011229"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Meenakshi S."));

        // Manager deactivates the Admin account -> login fails
        mockMvc.perform(put("/api/v1/manager/admins/" + newAdminId + "/status")
                        .header("Authorization", "Bearer " + managerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "accountStatus", "INACTIVE",
                                "reason", "Routine shift rotation"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accountStatus").value("INACTIVE"));

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", createdAdminEmail,
                                "password", "AdminOps@2026"))))
                .andExpect(status().isUnauthorized());

        // Provider uploads a private verification document; Manager must NEVER view or download it
        String provToken = registerRegularProvider(uniqueEmail("mgr_priv_prov"), "Chennai", 13.08, 80.27)
                .get("accessToken").asText();
        MockMultipartFile docFile = new MockMultipartFile("file", "reg.png", "image/png", PNG_BYTES);
        MvcResult docRes = mockMvc.perform(multipart("/api/v1/providers/me/documents")
                        .file(docFile)
                        .param("documentType", "ORG_REGISTRATION")
                        .header("Authorization", "Bearer " + provToken))
                .andExpect(status().isCreated())
                .andReturn();
        String docId = objectMapper.readTree(docRes.getResponse().getContentAsString()).get("id").asText();

        // Manager workspace sync contains oversight data but strips private verificationDocuments
        MvcResult syncRes = mockMvc.perform(get("/api/v1/workspace/sync")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationDocuments", hasSize(0)))
                .andReturn();
        JsonNode syncJson = objectMapper.readTree(syncRes.getResponse().getContentAsString());
        org.junit.jupiter.api.Assertions.assertTrue(syncJson.get("providers").size() >= 1);

        // Manager blocked (403) from Admin verification queue and document downloads
        mockMvc.perform(get("/api/v1/admin/verifications")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/admin/verifications/documents/" + docId + "/download")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/providers/documents/" + docId + "/download")
                        .header("Authorization", "Bearer " + managerToken))
                .andExpect(status().isForbidden());
    }
}
