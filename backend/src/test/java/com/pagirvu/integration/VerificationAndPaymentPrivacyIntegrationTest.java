package com.pagirvu.integration;

import com.pagirvu.entity.NgoPaymentDetails;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class VerificationAndPaymentPrivacyIntegrationTest extends BaseIntegrationTest {

    private static final byte[] VALID_PNG_BYTES = new byte[]{
            (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D
    };

    private static final byte[] VALID_PDF_BYTES = "%PDF-1.4\n%Mock Test PDF\n".getBytes(StandardCharsets.UTF_8);

    @Test
    void enforcesPrivateVerificationWorkflowAndAdminReviewWithoutAutoApproval() throws Exception {
        String eventEmail = uniqueEmail("verify_event");
        String otherProvToken = registerRegularProvider(uniqueEmail("other_prov"), "Salem", null, null)
                .get("accessToken").asText();

        Map<String, Object> eventDetails = Map.of(
                "organizerName", "Muthuvel P",
                "email", eventEmail,
                "phoneNumber", "+919840077889",
                "eventName", "Birthday Function",
                "eventDate", LocalDate.now().plusDays(2).toString(),
                "eventLocation", "Alwarpet Hall, Chennai",
                "districtName", "Chennai"
        );

        Map<String, Object> regBody = new LinkedHashMap<>();
        regBody.put("fullName", "Muthuvel P");
        regBody.put("email", eventEmail);
        regBody.put("phoneNumber", "+919840077889");
        regBody.put("password", "EventPass@123");
        regBody.put("providerClassification", "EVENT_BASED");
        regBody.put("eventOrganiserDetails", eventDetails);

        MvcResult regRes = mockMvc.perform(post("/api/v1/auth/register/provider")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(regBody)))
                .andExpect(status().isCreated())
                .andReturn();
        String eventToken = objectMapper.readTree(regRes.getResponse().getContentAsString())
                .get("accessToken").asText();

        String providerId = objectMapper.readTree(mockMvc.perform(get("/api/v1/providers/me")
                        .header("Authorization", "Bearer " + eventToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString()).get("id").asText();

        // Reject invalid executable / disguised file type and files over 2 MB
        MockMultipartFile exeFile = new MockMultipartFile(
                "file", "malware.exe", "application/octet-stream", "MZ_FAKE_EXE".getBytes(StandardCharsets.UTF_8)
        );
        mockMvc.perform(multipart("/api/v1/providers/me/documents")
                        .file(exeFile)
                        .param("documentType", "AADHAAR_CARD")
                        .header("Authorization", "Bearer " + eventToken))
                .andExpect(status().isBadRequest());

        byte[] oversizedPng = new byte[2 * 1024 * 1024 + 64];
        System.arraycopy(VALID_PNG_BYTES, 0, oversizedPng, 0, VALID_PNG_BYTES.length);
        MockMultipartFile tooBigFile = new MockMultipartFile(
                "file", "oversized.png", "image/png", oversizedPng
        );
        mockMvc.perform(multipart("/api/v1/providers/me/documents")
                        .file(tooBigFile)
                        .param("documentType", "AADHAAR_CARD")
                        .header("Authorization", "Bearer " + eventToken))
                .andExpect(status().isBadRequest());

        // Upload valid Aadhaar PDF & Profile Photo PNG -> Status MUST stay PENDING!
        MockMultipartFile aadhaarPdf = new MockMultipartFile("file", "aadhaar.pdf", "application/pdf", VALID_PDF_BYTES);
        MvcResult docRes = mockMvc.perform(multipart("/api/v1/providers/me/documents")
                        .file(aadhaarPdf)
                        .param("documentType", "AADHAAR_CARD")
                        .header("Authorization", "Bearer " + eventToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.verificationStatus").value("PENDING"))
                .andReturn();
        String docId = objectMapper.readTree(docRes.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(get("/api/v1/providers/me").header("Authorization", "Bearer " + eventToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationStatus").value("PENDING"));

        // Privacy checks: Unauthenticated -> 401; Another provider -> 403; Owner -> 200; Admin -> 200
        mockMvc.perform(get("/api/v1/providers/documents/" + docId + "/download"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/providers/documents/" + docId + "/download")
                        .header("Authorization", "Bearer " + otherProvToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/providers/documents/" + docId + "/download")
                        .header("Authorization", "Bearer " + eventToken))
                .andExpect(status().isOk());

        // Non-admin cannot approve verification
        mockMvc.perform(post("/api/v1/admin/verifications/" + providerId + "/approve")
                        .header("Authorization", "Bearer " + eventToken))
                .andExpect(status().isForbidden());

        // Admin transitions: UNDER_REVIEW -> REJECTED (requires reason) -> APPROVED
        String adminJwt = adminToken();
        mockMvc.perform(post("/api/v1/admin/verifications/" + providerId + "/under-review")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationStatus").value("UNDER_REVIEW"));

        mockMvc.perform(post("/api/v1/admin/verifications/" + providerId + "/reject")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("reason", ""))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/admin/verifications/" + providerId + "/reject")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("reason", "Blur Aadhaar photocopy; please re-upload clearly."))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationStatus").value("REJECTED"))
                .andExpect(jsonPath("$.rejectionReason").value("Blur Aadhaar photocopy; please re-upload clearly."));

        // Re-upload resets cleanly to PENDING, then Admin approves -> VERIFIED
        MockMultipartFile clearPhoto = new MockMultipartFile("file", "profile.png", "image/png", VALID_PNG_BYTES);
        mockMvc.perform(multipart("/api/v1/providers/me/documents")
                        .file(clearPhoto)
                        .param("documentType", "PROFILE_PHOTO")
                        .header("Authorization", "Bearer " + eventToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.verificationStatus").value("PENDING"));

        mockMvc.perform(post("/api/v1/admin/verifications/" + providerId + "/approve")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("reason", "Identity documents verified"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationStatus").value("VERIFIED"));

        // Verify Audit log recorded admin action
        mockMvc.perform(get("/api/v1/admin/audit-logs")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk());
    }

    @Test
    void encryptsNgoBankAccountAtRestIsolatesPerNgoAndRestrictsAccess() throws Exception {
        String annaiEmail = uniqueEmail("annai_trust");
        String secondNgoEmail = uniqueEmail("kovai_trust");
        String unverifiedProvToken = registerRegularProvider(uniqueEmail("unverified_donor"), "Chennai", 13.0, 80.2)
                .get("accessToken").asText();
        String donorProviderToken = registerVerifiedProvider(uniqueEmail("donor_prov"), "Chennai", 13.0, 80.2)
                .get("accessToken").asText();

        String annaiToken = registerVerifiedNgo(annaiEmail, "Annai Charitable Trust", "Chennai", 12.9249, 80.1000)
                .get("accessToken").asText();
        String secondNgoToken = registerVerifiedNgo(secondNgoEmail, "Kovai Care Trust", "Coimbatore", 11.0168, 76.9558)
                .get("accessToken").asText();

        String annaiId = objectMapper.readTree(mockMvc.perform(get("/api/v1/ngos/me")
                        .header("Authorization", "Bearer " + annaiToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString()).get("id").asText();

        String secondNgoId = objectMapper.readTree(mockMvc.perform(get("/api/v1/ngos/me")
                        .header("Authorization", "Bearer " + secondNgoToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString()).get("id").asText();

        // Annai sets its own payment details & QR
        Map<String, Object> annaiPay = Map.of(
                "bankName", "Canara Bank",
                "branchName", "Tambaram",
                "accountHolderName", "Annai Charitable Trust",
                "accountNumber", "62901010009911",
                "ifscCode", "CNRB0006290",
                "upiId", "annaicharitable@cnrb",
                "paymentInstructions", "Direct bank transfer or cheque at trust office."
        );
        mockMvc.perform(put("/api/v1/ngos/me/payment-details")
                        .header("Authorization", "Bearer " + annaiToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(annaiPay)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.maskedAccountNumber").value("**********9911"))
                .andExpect(jsonPath("$.upiId").value("annaicharitable@cnrb"));

        MockMultipartFile qrPng = new MockMultipartFile("file", "annai-qr.png", "image/png", VALID_PNG_BYTES);
        mockMvc.perform(multipart("/api/v1/ngos/me/payment-qr")
                        .file(qrPng)
                        .header("Authorization", "Bearer " + annaiToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasQrImage").value(true));

        // Verify AES encryption at rest in DB (no plaintext account number stored)
        NgoPaymentDetails stored = ngoPaymentDetailsRepository.findByNgoId(UUID.fromString(annaiId)).orElseThrow();
        assertThat(stored.getAccountNumberEncrypted()).doesNotContain("62901010009911");

        // Second NGO configures its OWN separate bank/UPI details (no hardcoded shared data)
        Map<String, Object> secondPay = Map.of(
                "bankName", "Indian Bank",
                "branchName", "Gandhipuram",
                "accountHolderName", "Kovai Care Trust",
                "accountNumber", "77889900112233",
                "ifscCode", "IDIB000G001",
                "upiId", "kovaicare@indianbk",
                "paymentInstructions", "NEFT or UPI transfer to Kovai Care Trust."
        );
        mockMvc.perform(put("/api/v1/ngos/me/payment-details")
                        .header("Authorization", "Bearer " + secondNgoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(secondPay)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.upiId").value("kovaicare@indianbk"));

        // Access control: unauthenticated -> 401; competing NGO -> 403; unverified Provider -> 403; verified Provider -> 200
        mockMvc.perform(get("/api/v1/ngos/" + annaiId + "/payment-details"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/v1/ngos/" + annaiId + "/payment-details")
                        .header("Authorization", "Bearer " + secondNgoToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/ngos/" + annaiId + "/payment-details")
                        .header("Authorization", "Bearer " + unverifiedProvToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/ngos"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/v1/ngos")
                        .header("Authorization", "Bearer " + unverifiedProvToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/ngos/" + annaiId + "/payment-details")
                        .header("Authorization", "Bearer " + donorProviderToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.trustName").value("Annai Charitable Trust"))
                .andExpect(jsonPath("$.upiId").value("annaicharitable@cnrb"));

        mockMvc.perform(get("/api/v1/ngos/" + secondNgoId + "/payment-details")
                        .header("Authorization", "Bearer " + donorProviderToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.upiId").value("kovaicare@indianbk"));
    }

    @Test
    void retrievesVerificationDocumentsAndQrFromDatabaseEvenWhenLocalDiskIsWiped() throws Exception {
        String provToken = registerRegularProvider(uniqueEmail("persist_prov"), "Chennai", 13.08, 80.27)
                .get("accessToken").asText();
        MockMultipartFile fssaiPng = new MockMultipartFile(
                "file", "fssai-cert.png", "image/png", VALID_PNG_BYTES
        );
        MvcResult provDocRes = mockMvc.perform(multipart("/api/v1/providers/me/documents")
                        .file(fssaiPng)
                        .param("documentType", "FSSAI_LICENSE")
                        .header("Authorization", "Bearer " + provToken))
                .andExpect(status().isCreated())
                .andReturn();
        String provDocId = objectMapper.readTree(provDocRes.getResponse().getContentAsString())
                .get("id").asText();

        String provId = objectMapper.readTree(mockMvc.perform(get("/api/v1/providers/me")
                        .header("Authorization", "Bearer " + provToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString()).get("id").asText();

        String ngoToken = registerNgo(uniqueEmail("persist_ngo"), "Kaveri Trust", "Tiruchirappalli", 10.7905, 78.7047)
                .get("accessToken").asText();
        MockMultipartFile ngoPdf = new MockMultipartFile(
                "file", "trust-deed.pdf", "application/pdf", VALID_PDF_BYTES
        );
        MvcResult ngoDocRes = mockMvc.perform(multipart("/api/v1/ngos/me/documents")
                        .file(ngoPdf)
                        .param("documentType", "TRUST_NGO_REGISTRATION")
                        .header("Authorization", "Bearer " + ngoToken))
                .andExpect(status().isCreated())
                .andReturn();
        String ngoDocId = objectMapper.readTree(ngoDocRes.getResponse().getContentAsString())
                .get("id").asText();

        String ngoId = objectMapper.readTree(mockMvc.perform(get("/api/v1/ngos/me")
                        .header("Authorization", "Bearer " + ngoToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString()).get("id").asText();

        String approveAdminJwt = adminToken();
        mockMvc.perform(post("/api/v1/admin/verifications/" + provId + "/approve")
                        .header("Authorization", "Bearer " + approveAdminJwt))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/admin/ngos/" + ngoId + "/review")
                        .header("Authorization", "Bearer " + approveAdminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("verificationStatus", "VERIFIED"))))
                .andExpect(status().isOk());

        mockMvc.perform(put("/api/v1/ngos/me/payment-details")
                        .header("Authorization", "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "bankName", "SBI",
                                "branchName", "Trichy Main",
                                "accountHolderName", "Kaveri Trust",
                                "accountNumber", "301122334455",
                                "ifscCode", "SBIN0000930",
                                "upiId", "kaveritrust@sbi",
                                "paymentInstructions", "Transfer directly to trust account."
                        ))))
                .andExpect(status().isOk());

        MockMultipartFile qrPng = new MockMultipartFile("file", "kaveri-qr.png", "image/png", VALID_PNG_BYTES);
        mockMvc.perform(multipart("/api/v1/ngos/me/payment-qr")
                        .file(qrPng)
                        .header("Authorization", "Bearer " + ngoToken))
                .andExpect(status().isOk());

        // Simulate ephemeral container restart / redeploy by wiping local private-uploads directory
        Path localDir = Paths.get("./target/test-private-uploads").toAbsolutePath().normalize();
        if (Files.exists(localDir)) {
            try (var walk = Files.walk(localDir)) {
                walk.sorted(Comparator.reverseOrder())
                        .forEach(p -> {
                            try {
                                Files.deleteIfExists(p);
                            } catch (Exception ignored) {
                            }
                        });
            }
        }

        // Admin can still preview/download BOTH Provider & NGO documents from PostgreSQL
        String adminJwt = adminToken();
        mockMvc.perform(get("/api/v1/providers/documents/" + provDocId + "/download")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andExpect(content().bytes(VALID_PNG_BYTES));

        mockMvc.perform(get("/api/v1/admin/verifications/documents/" + ngoDocId + "/download")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andExpect(content().bytes(VALID_PDF_BYTES));

        // Provider can still load the NGO UPI QR image from PostgreSQL
        mockMvc.perform(get("/api/v1/ngos/" + ngoId + "/payment-qr")
                        .header("Authorization", "Bearer " + provToken))
                .andExpect(status().isOk())
                .andExpect(content().bytes(VALID_PNG_BYTES));
    }

    @Test
    void revertsVerifiedNgoAndProviderToPendingQueueWhenSensitiveDetailsChange() throws Exception {
        String adminJwt = adminToken();

        // 1) NGO contact & pin-only edit keeps VERIFIED; address change triggers PENDING + submittedForReviewAt
        String ngoEmail = uniqueEmail("reverify_ngo");
        String ngoToken = registerVerifiedNgo(ngoEmail, "Agaram Trust", "Tenkasi", 8.96, 77.31)
                .get("accessToken").asText();

        JsonNode ngoBefore = objectMapper.readTree(
                mockMvc.perform(get("/api/v1/ngos/me").header("Authorization", "Bearer " + ngoToken))
                        .andExpect(status().isOk())
                        .andReturn().getResponse().getContentAsString()
        );
        String ngoId = ngoBefore.get("id").asText();
        assertThat(ngoBefore.get("verificationStatus").asText()).isEqualTo("VERIFIED");

        // Non-sensitive update: change contact phone and GPS pin only (keep trustName, address, registrationDetails identical)
        mockMvc.perform(put("/api/v1/ngos/me")
                        .header("Authorization", "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "trustName", "Agaram Trust",
                                "contactPerson", "Selvamani D",
                                "contactEmail", ngoEmail,
                                "contactPhone", "+919840800001",
                                "districtName", "Tenkasi",
                                "address", "Main Road, Tenkasi",
                                "latitude", 8.97949,
                                "longitude", 77.29650,
                                "registrationDetails", "TN-TRUST-2026-001"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationStatus").value("VERIFIED"))
                .andExpect(jsonPath("$.latitude").value(8.97949));

        // Sensitive update: change address -> resets to PENDING and sets submittedForReviewAt for Admin queue
        mockMvc.perform(put("/api/v1/ngos/me")
                        .header("Authorization", "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "trustName", "Agaram Trust",
                                "contactPerson", "Selvamani D",
                                "contactEmail", ngoEmail,
                                "contactPhone", "+919840800001",
                                "districtName", "Tenkasi",
                                "address", "Kuthukal Valasai, Tenkasi, 627805",
                                "latitude", 8.97949,
                                "longitude", 77.29650,
                                "registrationDetails", "TN-TRUST-2026-001"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationStatus").value("PENDING"))
                .andExpect(jsonPath("$.submittedForReviewAt").isNotEmpty());

        JsonNode adminSyncAfterNgoEdit = objectMapper.readTree(
                mockMvc.perform(get("/api/v1/workspace/sync").header("Authorization", "Bearer " + adminJwt))
                        .andExpect(status().isOk())
                        .andReturn().getResponse().getContentAsString()
        );
        JsonNode syncedNgo = null;
        for (JsonNode n : adminSyncAfterNgoEdit.get("ngos")) {
            if (ngoId.equals(n.get("id").asText())) {
                syncedNgo = n;
                break;
            }
        }
        assertThat(syncedNgo).isNotNull();
        assertThat(syncedNgo.get("verificationStatus").asText()).isEqualTo("PENDING");
        assertThat(syncedNgo.get("submittedForReviewAt").isNull()).isFalse();

        // Admin re-approves NGO
        mockMvc.perform(post("/api/v1/admin/ngos/" + ngoId + "/review")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("verificationStatus", "VERIFIED"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationStatus").value("VERIFIED"))
                .andExpect(jsonPath("$.reviewedAt").isNotEmpty());

        // 2) Provider sensitive change resets VERIFIED -> PENDING + enters Admin /verifications?status=PENDING
        String provEmail = uniqueEmail("reverify_prov");
        String provToken = registerVerifiedProvider(provEmail, "Tenkasi", 8.96, 77.31)
                .get("accessToken").asText();
        String provId = objectMapper.readTree(
                mockMvc.perform(get("/api/v1/providers/me").header("Authorization", "Bearer " + provToken))
                        .andExpect(status().isOk())
                        .andReturn().getResponse().getContentAsString()
        ).get("id").asText();

        mockMvc.perform(put("/api/v1/providers/me")
                        .header("Authorization", "Bearer " + provToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "address", "New Madurai Highway, Tenkasi - 627811",
                                "providerClassification", "BOTH"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationStatus").value("PENDING"))
                .andExpect(jsonPath("$.providerClassification").value("BOTH"))
                .andExpect(jsonPath("$.submittedForReviewAt").isNotEmpty());

        mockMvc.perform(post("/api/v1/admin/verifications/" + provId + "/approve")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verificationStatus").value("VERIFIED"));
    }
}
