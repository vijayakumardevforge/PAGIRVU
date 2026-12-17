package com.pagirvu.integration;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ExtendedFullProjectIntegrationTest extends BaseIntegrationTest {

    @Test
    void fullWorkspaceSyncRequirementsDistributionsMoneyAndPublicEndpoints() throws Exception {
        // Public summary and contact endpoints
        mockMvc.perform(get("/api/v1/public/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verifiedProvidersCount").exists());

        mockMvc.perform(post("/api/v1/public/contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Aravind",
                                "email", "aravind@example.in",
                                "organisationName", "Madurai Trust",
                                "subject", "Onboarding",
                                "message", "Need help uploading documents"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.subject").value("Onboarding"));

        // Register verified provider & NGO, then coordinate Food -> Handover -> Receipt -> Distribution + Money
        String provToken = registerVerifiedProvider(uniqueEmail("ext_prov"), "Chennai", 13.08, 80.27)
                .get("accessToken").asText();
        String ngoEmail = uniqueEmail("ext_ngo");
        String ngoToken = registerVerifiedNgo(ngoEmail, "Full Workflow Trust", "Chennai", 13.05, 80.25)
                .get("accessToken").asText();
        String ngoId = objectMapper.readTree(mockMvc.perform(get("/api/v1/ngos/me")
                        .header("Authorization", "Bearer " + ngoToken))
                .andReturn().getResponse().getContentAsString()).get("id").asText();

        // NGO creates Requirement
        MvcResult reqRes = mockMvc.perform(post("/api/v1/requirements")
                        .header("Authorization", "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "donationType", "FOOD",
                                "title", "Evening Meal Packs Needed",
                                "mealCategory", "DINNER",
                                "requiredQuantity", 60,
                                "quantityUnit", "SERVINGS",
                                "requiredDate", LocalDate.now().plusDays(1).toString(),
                                "location", "Tambaram, Chennai",
                                "notes", "For shelter residents"))))
                .andExpect(status().isCreated())
                .andReturn();
        String requirementId = objectMapper.readTree(reqRes.getResponse().getContentAsString()).get("id").asText();

        // Provider creates Food listing
        Map<String, Object> foodBody = new LinkedHashMap<>();
        foodBody.put("title", "Full-Stack Sambar Sadam Packs");
        foodBody.put("description", "Freshly packed hot vegetarian meal packs");
        foodBody.put("foodType", "PLANNED");
        foodBody.put("mealCategory", "DINNER");
        foodBody.put("preparationPackagingDescription", "Foil-lined meal containers");
        foodBody.put("servingMethod", "INDIVIDUALLY_PACKED");
        foodBody.put("servingsCount", 100);
        foodBody.put("preparationDatetime", OffsetDateTime.now(ZoneOffset.UTC).minusMinutes(20).toString());
        foodBody.put("bestBeforeDatetime", OffsetDateTime.now(ZoneOffset.UTC).plusHours(5).toString());
        foodBody.put("unservedHumanConsumableConfirmed", true);
        foodBody.put("districtId", districtId("Chennai"));
        foodBody.put("pickupAddress", "Taramani, Chennai");
        foodBody.put("latitude", 12.9896);
        foodBody.put("longitude", 80.2494);

        MvcResult foodRes = mockMvc.perform(post("/api/v1/donations/food")
                        .header("Authorization", "Bearer " + provToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(foodBody)))
                .andExpect(status().isCreated())
                .andReturn();
        String foodId = objectMapper.readTree(foodRes.getResponse().getContentAsString()).get("id").asText();

        // Provider responds to NGO requirement -> NGO accepts proposal
        MvcResult offerRes = mockMvc.perform(post("/api/v1/requirements/" + requirementId + "/respond")
                        .header("Authorization", "Bearer " + provToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "donationId", foodId,
                                "proposedQuantity", 60,
                                "note", "Can send 60 servings"))))
                .andExpect(status().isCreated())
                .andReturn();
        String reqLinkId = objectMapper.readTree(offerRes.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(post("/api/v1/requests/" + reqLinkId + "/ngo-accept")
                        .header("Authorization", "Bearer " + ngoToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.requestStatus").value("ACCEPTED"));

        // Provider dispatches Handover batch -> NGO confirms Receipt -> logs Distribution
        MvcResult handoverRes = mockMvc.perform(post("/api/v1/deliveries/handover")
                        .header("Authorization", "Bearer " + provToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "donationRequestId", reqLinkId,
                                "batchLabel", "Batch #1 Evening",
                                "quantitySent", 60,
                                "pickupContact", "Ravi +919840011122",
                                "conditionNote", "Hot containers sealed"))))
                .andExpect(status().isCreated())
                .andReturn();
        String deliveryId = objectMapper.readTree(handoverRes.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(post("/api/v1/deliveries/" + deliveryId + "/confirm-receipt")
                        .header("Authorization", "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "quantityReceived", 60,
                                "conditionNote", "All 60 packs arrived intact",
                                "discrepancyFlagged", false))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.quantityReceived").value(60));

        mockMvc.perform(post("/api/v1/distributions")
                        .header("Authorization", "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "deliveryId", deliveryId,
                                "distributedQuantity", 60,
                                "distributionDate", LocalDate.now().toString(),
                                "beneficiarySummary", "Tambaram Shelter Residents (60 beneficiaries)",
                                "notes", "Distributed hot dinner"))))
                .andExpect(status().isCreated());

        // Money donation is optional by default: rejected until the NGO opts in via Trust Profile / payment details
        mockMvc.perform(post("/api/v1/money-donations")
                        .header("Authorization", "Bearer " + provToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ngoId", ngoId,
                                "reportedAmount", 15000,
                                "currency", "INR",
                                "contributionDate", LocalDate.now().toString(),
                                "referenceNote", "NEFT-2026-9988",
                                "donorNote", "Should fail before opt-in"))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/v1/ngos/me/payment-details")
                        .header("Authorization", "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "bankName", "Canara Bank",
                                "branchName", "Tambaram",
                                "accountHolderName", "Full Workflow Trust",
                                "accountNumber", "112233445566",
                                "ifscCode", "CNRB0000945",
                                "upiId", "fullworkflow@cnrb",
                                "paymentInstructions", "NEFT or UPI"))))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/ngos/me")
                        .header("Authorization", "Bearer " + ngoToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.acceptsMoneyDonations").value(true));

        // Money donation reported by Provider -> Confirmed by NGO
        MvcResult moneyRes = mockMvc.perform(post("/api/v1/money-donations")
                        .header("Authorization", "Bearer " + provToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ngoId", ngoId,
                                "reportedAmount", 15000,
                                "currency", "INR",
                                "contributionDate", LocalDate.now().toString(),
                                "referenceNote", "NEFT-2026-9988",
                                "donorNote", "Monthly ration support"))))
                .andExpect(status().isCreated())
                .andReturn();
        String moneyId = objectMapper.readTree(moneyRes.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(post("/api/v1/money-donations/" + moneyId + "/confirm")
                        .header("Authorization", "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "confirmedAmount", 15000,
                                "ngoNote", "Received in Canara Bank account"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.confirmationStatus").value("CONFIRMED"));

        // Workspace sync returns live synchronized collections for Provider, NGO, and Admin
        mockMvc.perform(get("/api/v1/workspace/sync").header("Authorization", "Bearer " + provToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.donations").isArray())
                .andExpect(jsonPath("$.moneyDonations[0].confirmationStatus").value("CONFIRMED"));

        mockMvc.perform(get("/api/v1/workspace/sync").header("Authorization", "Bearer " + adminToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.contactMessages").isArray())
                .andExpect(jsonPath("$.auditLogs").isArray());

        // NGO cannot switch registered district after onboarding
        mockMvc.perform(put("/api/v1/ngos/me")
                        .header("Authorization", "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "trustName", "Full Workflow Trust",
                                "contactPerson", "Selvamani D",
                                "contactEmail", ngoEmail,
                                "contactPhone", "+919840866778",
                                "districtId", districtId("Coimbatore"),
                                "address", "Main Road, Chennai",
                                "registrationDetails", "TN-TRUST-2026-001",
                                "acceptsMoneyDonations", false))))
                .andExpect(status().isBadRequest());

        // NGO can also turn off direct money donations later in its Trust Profile while keeping its district
        mockMvc.perform(put("/api/v1/ngos/me")
                        .header("Authorization", "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "trustName", "Full Workflow Trust",
                                "contactPerson", "Selvamani D",
                                "contactEmail", ngoEmail,
                                "contactPhone", "+919840866778",
                                "districtId", districtId("Chennai"),
                                "address", "Main Road, Chennai",
                                "registrationDetails", "TN-TRUST-2026-001",
                                "acceptsMoneyDonations", false))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.acceptsMoneyDonations").value(false));
    }
}
