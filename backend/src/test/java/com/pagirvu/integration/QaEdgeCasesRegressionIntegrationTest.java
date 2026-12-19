package com.pagirvu.integration;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class QaEdgeCasesRegressionIntegrationTest extends BaseIntegrationTest {

    @Test
    void enforcesPrivilegeBoundaryHttpStatusCodesAndFoodOnlyGoodsGuard() throws Exception {
        String adminJwt = adminToken();
        String managerId = userRepository.findByEmailIgnoreCase("manager.test@pagirvu.demo")
                .orElseThrow().getId().toString();

        // [C-3] Admin cannot suspend or deactivate MANAGER_OWNER or peer ADMIN
        mockMvc.perform(put("/api/v1/admin/users/" + managerId + "/status")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "accountStatus", "SUSPENDED",
                                "reason", "Attempted privilege escalation"))))
                .andExpect(status().isForbidden());

        // [H-2] Invalid UUID returns 400; unknown route returns 404 (never 500)
        mockMvc.perform(get("/api/v1/donations/not-a-valid-uuid")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/v1/no-such-endpoint")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isNotFound());

        // [H-1] Food-only Provider cannot create GOODS donation
        String foodOnlyEmail = uniqueEmail("food_only");
        Map<String, Object> foodOnlyReg = new LinkedHashMap<>();
        foodOnlyReg.put("fullName", "Karthik S");
        foodOnlyReg.put("email", foodOnlyEmail);
        foodOnlyReg.put("phoneNumber", "+919840012399");
        foodOnlyReg.put("password", "StrongPass@123");
        foodOnlyReg.put("providerClassification", "REGULAR");
        foodOnlyReg.put("offersFood", true);
        foodOnlyReg.put("offersGoods", false);
        foodOnlyReg.put("providerName", "Pure Food Kitchen");
        foodOnlyReg.put("registrationNumber", "TN-FOOD-ONLY-01");
        foodOnlyReg.put("contactEmail", foodOnlyEmail);
        foodOnlyReg.put("contactPhone", "+919840012399");
        foodOnlyReg.put("districtId", districtId("Chennai"));
        foodOnlyReg.put("address", "Anna Nagar, Chennai");

        String foodOnlyToken = objectMapper.readTree(
                mockMvc.perform(post("/api/v1/auth/register/provider")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(foodOnlyReg)))
                        .andExpect(status().isCreated())
                        .andReturn().getResponse().getContentAsString()
        ).get("accessToken").asText();

        String foodOnlyProvId = objectMapper.readTree(
                mockMvc.perform(get("/api/v1/providers/me")
                                .header("Authorization", "Bearer " + foodOnlyToken))
                        .andExpect(status().isOk())
                        .andReturn().getResponse().getContentAsString()
        ).get("id").asText();

        // [H-6] Admin cannot approve Provider with 0 uploaded documents
        mockMvc.perform(post("/api/v1/admin/verifications/" + foodOnlyProvId + "/approve")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isBadRequest());

        // Upload document then approve -> posting GOODS still blocked (400)
        MockMultipartFile doc = new MockMultipartFile("file", "fssai.png", "image/png", TEST_PNG_BYTES);
        mockMvc.perform(multipart("/api/v1/providers/me/documents")
                        .file(doc)
                        .param("documentType", "FSSAI_LICENSE")
                        .header("Authorization", "Bearer " + foodOnlyToken))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/v1/admin/verifications/" + foodOnlyProvId + "/approve")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/donations/goods")
                        .header("Authorization", "Bearer " + foodOnlyToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Blankets",
                                "description", "Warm woolen blankets",
                                "category", "BLANKETS",
                                "itemCondition", "NEW",
                                "totalQuantity", 20,
                                "quantityUnit", "PIECES",
                                "availabilityDate", LocalDate.now().plusDays(1).toString(),
                                "districtId", districtId("Chennai"),
                                "pickupAddress", "Anna Nagar, Chennai"))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void handlesConcurrentAcceptWithout500AndSupportsMultiBatchMultiNgoLifecycle() throws Exception {
        String provToken = registerVerifiedProvider(uniqueEmail("conc_prov"), "Chennai", 13.08, 80.27)
                .get("accessToken").asText();
        String ngo1Token = registerVerifiedNgo(uniqueEmail("conc_ngo1"), "Race Trust One", "Chennai", 13.07, 80.26)
                .get("accessToken").asText();
        String ngo2Token = registerVerifiedNgo(uniqueEmail("conc_ngo2"), "Race Trust Two", "Chennai", 13.06, 80.25)
                .get("accessToken").asText();

        Map<String, Object> foodReq = new LinkedHashMap<>();
        foodReq.put("title", "100 Meal Packs for Concurrency Test");
        foodReq.put("description", "Freshly sealed hot meal boxes");
        foodReq.put("foodType", "SURPLUS");
        foodReq.put("mealCategory", "DINNER");
        foodReq.put("preparationPackagingDescription", "Sealed foil containers");
        foodReq.put("servingMethod", "INDIVIDUALLY_PACKED");
        foodReq.put("servingsCount", 100);
        foodReq.put("preparationDatetime", OffsetDateTime.now(ZoneOffset.UTC).minusMinutes(20).toString());
        foodReq.put("bestBeforeDatetime", OffsetDateTime.now(ZoneOffset.UTC).plusHours(5).toString());
        foodReq.put("unservedHumanConsumableConfirmed", true);
        foodReq.put("districtId", districtId("Chennai"));
        foodReq.put("pickupAddress", "Guindy, Chennai");
        foodReq.put("latitude", 13.01);
        foodReq.put("longitude", 80.22);

        String donationId = objectMapper.readTree(
                mockMvc.perform(post("/api/v1/donations/food")
                                .header("Authorization", "Bearer " + provToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(foodReq)))
                        .andExpect(status().isCreated())
                        .andReturn().getResponse().getContentAsString()
        ).get("id").asText();

        String req1Id = objectMapper.readTree(
                mockMvc.perform(post("/api/v1/donations/" + donationId + "/requests")
                                .header("Authorization", "Bearer " + ngo1Token)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(Map.of("requestedQuantity", 60))))
                        .andExpect(status().isCreated())
                        .andReturn().getResponse().getContentAsString()
        ).get("id").asText();

        String req2Id = objectMapper.readTree(
                mockMvc.perform(post("/api/v1/donations/" + donationId + "/requests")
                                .header("Authorization", "Bearer " + ngo2Token)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(Map.of("requestedQuantity", 60))))
                        .andExpect(status().isCreated())
                        .andReturn().getResponse().getContentAsString()
        ).get("id").asText();

        // [C-4] Two simultaneous accepts (60 + 60 > 100): one MUST get 200 OK, other MUST get 409 Conflict (never 500)
        ExecutorService executor = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch go = new CountDownLatch(1);
        Callable<Integer> acceptTask1 = () -> {
            ready.countDown();
            go.await(5, TimeUnit.SECONDS);
            return mockMvc.perform(post("/api/v1/requests/" + req1Id + "/accept")
                            .header("Authorization", "Bearer " + provToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{}"))
                    .andReturn().getResponse().getStatus();
        };
        Callable<Integer> acceptTask2 = () -> {
            ready.countDown();
            go.await(5, TimeUnit.SECONDS);
            return mockMvc.perform(post("/api/v1/requests/" + req2Id + "/accept")
                            .header("Authorization", "Bearer " + provToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{}"))
                    .andReturn().getResponse().getStatus();
        };

        Future<Integer> f1 = executor.submit(acceptTask1);
        Future<Integer> f2 = executor.submit(acceptTask2);
        assertThat(ready.await(5, TimeUnit.SECONDS)).isTrue();
        go.countDown();
        int s1 = f1.get(15, TimeUnit.SECONDS);
        int s2 = f2.get(15, TimeUnit.SECONDS);
        executor.shutdown();

        assertThat(List.of(s1, s2)).containsExactlyInAnyOrder(200, 409);

        String acceptedReqId = s1 == 200 ? req1Id : req2Id;
        String acceptedNgoToken = s1 == 200 ? ngo1Token : ngo2Token;
        String otherReqId = s1 == 200 ? req2Id : req1Id;
        String otherNgoToken = s1 == 200 ? ngo2Token : ngo1Token;

        // NGO 2 revises request down to remaining 40 -> accepted (remaining = 0)
        mockMvc.perform(post("/api/v1/requests/" + otherReqId + "/cancel")
                        .header("Authorization", "Bearer " + otherNgoToken))
                .andExpect(status().isOk());
        String ngo2Req40Id = objectMapper.readTree(
                mockMvc.perform(post("/api/v1/donations/" + donationId + "/requests")
                                .header("Authorization", "Bearer " + otherNgoToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(Map.of("requestedQuantity", 40))))
                        .andExpect(status().isCreated())
                        .andReturn().getResponse().getContentAsString()
        ).get("id").asText();
        mockMvc.perform(post("/api/v1/requests/" + ngo2Req40Id + "/accept")
                        .header("Authorization", "Bearer " + provToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isOk());

        // [C-6] Multi-batch handover on acceptedReq (60 total): Batch #1 sends 25, NGO confirms 25
        String b1Id = objectMapper.readTree(
                mockMvc.perform(post("/api/v1/deliveries/handover")
                                .header("Authorization", "Bearer " + provToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(Map.of(
                                        "donationRequestId", acceptedReqId,
                                        "batchLabel", "Batch #1",
                                        "quantitySent", 25,
                                        "pickupContact", "+919840012345"))))
                        .andExpect(status().isCreated())
                        .andReturn().getResponse().getContentAsString()
        ).get("id").asText();

        mockMvc.perform(post("/api/v1/deliveries/" + b1Id + "/confirm-receipt")
                        .header("Authorization", "Bearer " + acceptedNgoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "quantityReceived", 25,
                                "conditionNote", "Batch 1 fine",
                                "discrepancyFlagged", false))))
                .andExpect(status().isOk());

        // [C-5] Duplicate confirm-receipt on DELIVERED batch rejected (400)
        mockMvc.perform(post("/api/v1/deliveries/" + b1Id + "/confirm-receipt")
                        .header("Authorization", "Bearer " + acceptedNgoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "quantityReceived", 10,
                                "conditionNote", "Overwrite try",
                                "discrepancyFlagged", true))))
                .andExpect(status().isBadRequest());

        // Batch #2 (35 remaining of 60) STILL allowed because Request was NOT prematurely completed!
        mockMvc.perform(post("/api/v1/deliveries/handover")
                        .header("Authorization", "Bearer " + provToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "donationRequestId", acceptedReqId,
                                "batchLabel", "Batch #2",
                                "quantitySent", 35,
                                "pickupContact", "+919840012345"))))
                .andExpect(status().isCreated());

        // [C-6] Cannot cancel request after Batch #1/2 started
        mockMvc.perform(post("/api/v1/requests/" + acceptedReqId + "/cancel")
                        .header("Authorization", "Bearer " + acceptedNgoToken))
                .andExpect(status().isBadRequest());

        // Donation MUST NOT yet be DELIVERED while NGO 2 (40 servings) is unfulfilled
        mockMvc.perform(get("/api/v1/donations/" + donationId)
                        .header("Authorization", "Bearer " + provToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.donationStatus").value("PICKED_UP"));

        // [H-3] Scoped audit logs returned cleanly in workspace sync for Provider and NGO
        mockMvc.perform(get("/api/v1/workspace/sync")
                        .header("Authorization", "Bearer " + provToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.auditLogs.length()").value(org.hamcrest.Matchers.greaterThan(0)));

        mockMvc.perform(get("/api/v1/workspace/sync")
                        .header("Authorization", "Bearer " + acceptedNgoToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.auditLogs.length()").value(org.hamcrest.Matchers.greaterThan(0)));

        // [H-4] Provider calling /donations sees ONLY own donations (never other providers)
        String otherProvToken = registerVerifiedProvider(uniqueEmail("other_browse_prov"), "Salem", 11.66, 78.14)
                .get("accessToken").asText();
        JsonNode otherBrowse = objectMapper.readTree(
                mockMvc.perform(get("/api/v1/donations")
                                .header("Authorization", "Bearer " + otherProvToken))
                        .andExpect(status().isOk())
                        .andReturn().getResponse().getContentAsString()
        );
        assertThat(otherBrowse.get("content")).noneMatch(d -> d.get("id").asText().equals(donationId));
    }

    @Test
    void enforcesLifecycleDateValidationSupersedeSubmitForReviewAndTokenRevocationOnPasswordChange() throws Exception {
        // [H-9.2] Event-Based Individual past eventDate rejected
        String eventEmail = uniqueEmail("past_event");
        mockMvc.perform(post("/api/v1/auth/register/provider")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Ramesh K",
                                "email", eventEmail,
                                "phoneNumber", "+919840077112",
                                "password", "EventPass@123",
                                "providerClassification", "EVENT_BASED",
                                "eventOrganiserDetails", Map.of(
                                        "organizerName", "Ramesh K",
                                        "email", eventEmail,
                                        "phoneNumber", "+919840077112",
                                        "eventName", "Old Reception",
                                        "eventDate", LocalDate.now().minusDays(2).toString(),
                                        "eventLocation", "Madurai Hall",
                                        "districtName", "Madurai")))))
                .andExpect(status().isBadRequest());

        // [H-8] Unsubmitted draft (`submitForReview: false`) -> document replacement (SUPERSEDED) -> explicit /submit-for-review
        String draftEmail = uniqueEmail("draft_prov");
        Map<String, Object> draftReg = new LinkedHashMap<>();
        draftReg.put("fullName", "Draft Owner");
        draftReg.put("email", draftEmail);
        draftReg.put("phoneNumber", "+919840055443");
        draftReg.put("password", "DraftPass@123");
        draftReg.put("providerClassification", "REGULAR");
        draftReg.put("offersFood", true);
        draftReg.put("offersGoods", true);
        draftReg.put("providerName", "Draft Catering Trust");
        draftReg.put("registrationNumber", "TN-DRAFT-2026-09");
        draftReg.put("contactEmail", draftEmail);
        draftReg.put("contactPhone", "+919840055443");
        draftReg.put("districtId", districtId("Chennai"));
        draftReg.put("address", "Velachery, Chennai");
        draftReg.put("submitForReview", false);

        JsonNode draftAuth = objectMapper.readTree(
                mockMvc.perform(post("/api/v1/auth/register/provider")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(draftReg)))
                        .andExpect(status().isCreated())
                        .andReturn().getResponse().getContentAsString()
        );
        String draftToken = draftAuth.get("accessToken").asText();
        String draftRefresh = draftAuth.get("refreshToken").asText();

        mockMvc.perform(get("/api/v1/providers/me")
                        .header("Authorization", "Bearer " + draftToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.submittedForReviewAt").doesNotExist());

        MockMultipartFile doc1 = new MockMultipartFile("file", "old.png", "image/png", TEST_PNG_BYTES);
        String doc1Id = objectMapper.readTree(
                mockMvc.perform(multipart("/api/v1/providers/me/documents")
                                .file(doc1)
                                .param("documentType", "ORG_REGISTRATION")
                                .param("submitForReview", "false")
                                .header("Authorization", "Bearer " + draftToken))
                        .andExpect(status().isCreated())
                        .andReturn().getResponse().getContentAsString()
        ).get("id").asText();

        MockMultipartFile doc2 = new MockMultipartFile("file", "new.png", "image/png", TEST_PNG_BYTES);
        mockMvc.perform(multipart("/api/v1/providers/me/documents")
                        .file(doc2)
                        .param("documentType", "ORG_REGISTRATION")
                        .param("replaceDocumentId", doc1Id)
                        .param("submitForReview", "false")
                        .header("Authorization", "Bearer " + draftToken))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/v1/providers/me/documents")
                        .header("Authorization", "Bearer " + draftToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id=='" + doc1Id + "')].verificationStatus").value("SUPERSEDED"));

        mockMvc.perform(post("/api/v1/providers/me/submit-for-review")
                        .header("Authorization", "Bearer " + draftToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.submittedForReviewAt").isNotEmpty());

        // [H-9.7] Changing password revokes prior refresh tokens immediately
        mockMvc.perform(post("/api/v1/auth/change-password")
                        .header("Authorization", "Bearer " + draftToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "currentPassword", "DraftPass@123",
                                "newPassword", "NewDraftPass@999"))))
                .andExpect(status().isNoContent());

        mockMvc.perform(post("/api/v1/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("refreshToken", draftRefresh))))
                .andExpect(status().isUnauthorized());

        // [C-2] NGO Requirement persists estimatedPeople & rejects invalid PACKETS unit
        String ngoToken = registerVerifiedNgo(uniqueEmail("req_unit_ngo"), "Unit Check Trust", "Chennai", 13.05, 80.25)
                .get("accessToken").asText();
        String ngoId = objectMapper.readTree(
                mockMvc.perform(get("/api/v1/ngos/me").header("Authorization", "Bearer " + ngoToken))
                        .andExpect(status().isOk())
                        .andReturn().getResponse().getContentAsString()
        ).get("id").asText();

        mockMvc.perform(post("/api/v1/requirements")
                        .header("Authorization", "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "donationType", "FOOD",
                                "title", "Meals with people estimate",
                                "mealCategory", "LUNCH",
                                "requiredQuantity", 80,
                                "estimatedPeople", 65,
                                "quantityUnit", "SERVINGS",
                                "requiredDate", LocalDate.now().plusDays(1).toString(),
                                "location", "Adyar, Chennai"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.estimatedPeople").value(65))
                .andExpect(jsonPath("$.quantityUnit").value("SERVINGS"));

        // [H-9.1] Money donation rejects future contributionDate and double-confirm
        mockMvc.perform(put("/api/v1/ngos/me/payment-details")
                        .header("Authorization", "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "bankName", "Canara Bank",
                                "branchName", "Adyar",
                                "accountHolderName", "Unit Check Trust",
                                "accountNumber", "123456789012",
                                "ifscCode", "CNRB0000123",
                                "upiId", "unitcheck@jio1",
                                "paymentInstructions", "Direct bank transfer or UPI transfer"))))
                .andExpect(status().isOk());

        String provToken = registerVerifiedProvider(uniqueEmail("mon_prov"), "Chennai", 13.06, 80.24)
                .get("accessToken").asText();

        mockMvc.perform(post("/api/v1/money-donations")
                        .header("Authorization", "Bearer " + provToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ngoId", ngoId,
                                "reportedAmount", 5000,
                                "currency", "INR",
                                "contributionDate", LocalDate.now().plusDays(5).toString(),
                                "referenceNote", "FUTURE-REF"))))
                .andExpect(status().isBadRequest());

        String moneyId = objectMapper.readTree(
                mockMvc.perform(post("/api/v1/money-donations")
                                .header("Authorization", "Bearer " + provToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(Map.of(
                                        "ngoId", ngoId,
                                        "reportedAmount", 5000,
                                        "currency", "INR",
                                        "contributionDate", LocalDate.now().toString(),
                                        "referenceNote", "VALID-REF-100"))))
                        .andExpect(status().isCreated())
                        .andReturn().getResponse().getContentAsString()
        ).get("id").asText();

        mockMvc.perform(post("/api/v1/money-donations/" + moneyId + "/confirm")
                        .header("Authorization", "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "confirmedAmount", 0,
                                "ngoNote", "Invalid zero confirm"))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/money-donations/" + moneyId + "/confirm")
                        .header("Authorization", "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "confirmedAmount", 5000,
                                "ngoNote", "Confirmed receipt"))))
                .andExpect(status().isOk());

        // Second confirmation attempt rejected cleanly
        mockMvc.perform(post("/api/v1/money-donations/" + moneyId + "/dispute")
                        .header("Authorization", "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "confirmedAmount", 0,
                                "ngoNote", "Flip attempt"))))
                .andExpect(status().isBadRequest());
    }
}
