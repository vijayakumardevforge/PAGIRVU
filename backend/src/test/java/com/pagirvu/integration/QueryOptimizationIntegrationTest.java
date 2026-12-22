package com.pagirvu.integration;

import jakarta.persistence.EntityManagerFactory;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "spring.jpa.properties.hibernate.generate_statistics=true")
class QueryOptimizationIntegrationTest extends BaseIntegrationTest {

    @Autowired
    private EntityManagerFactory entityManagerFactory;

    private Statistics hibernateStats() {
        return entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
    }

    @Test
    void districtsCachePendingSyncPublicSummaryAndLoginStayBoundedInSqlQueries() throws Exception {
        Statistics stats = hibernateStats();
        stats.setStatisticsEnabled(true);

        // Warm district cache and assert subsequent reads execute 0 SQL queries
        mockMvc.perform(get("/api/v1/districts")).andExpect(status().isOk());
        stats.clear();
        MvcResult districtsSecond = mockMvc.perform(get("/api/v1/districts"))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(objectMapper.readTree(districtsSecond.getResponse().getContentAsString()).size()).isEqualTo(38);
        assertThat(stats.getPrepareStatementCount()).isZero();

        // Register pending NGO with payment details & document; verify bounded SQL on pending sync
        String pendingNgoEmail = uniqueEmail("Q_PendingNgo");
        Map<String, Object> paymentReq = new LinkedHashMap<>();
        paymentReq.put("bankName", "Canara Bank");
        paymentReq.put("branchName", "Tenkasi");
        paymentReq.put("accountHolderName", "Tenkasi Seva Trust");
        paymentReq.put("accountNumber", "123456789012");
        paymentReq.put("ifscCode", "CNRB0001234");
        paymentReq.put("upiId", "tenkasiseva@cnrb");
        paymentReq.put("paymentInstructions", "Direct UPI or NEFT");

        Map<String, Object> ngoRegReq = new LinkedHashMap<>();
        ngoRegReq.put("fullName", "Meenakshi R");
        ngoRegReq.put("email", pendingNgoEmail.toUpperCase());
        ngoRegReq.put("phoneNumber", "+919840123456");
        ngoRegReq.put("password", "StrongPass@123");
        ngoRegReq.put("trustName", "Tenkasi Seva Trust");
        ngoRegReq.put("contactPerson", "Meenakshi R");
        ngoRegReq.put("contactEmail", pendingNgoEmail.toLowerCase());
        ngoRegReq.put("contactPhone", "+919840123456");
        ngoRegReq.put("districtName", "Tenkasi");
        ngoRegReq.put("address", "21 Railway Feeder Road, Tenkasi");
        ngoRegReq.put("registrationDetails", "TN-TRUST-TKS-2026");
        ngoRegReq.put("acceptsMoneyDonations", true);
        ngoRegReq.put("paymentDetails", paymentReq);

        MvcResult ngoRegRes = mockMvc.perform(post("/api/v1/auth/register/ngo")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(ngoRegReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.email").value(pendingNgoEmail.toLowerCase()))
                .andReturn();
        String pendingNgoToken = objectMapper.readTree(ngoRegRes.getResponse().getContentAsString())
                .get("accessToken").asText();

        MockMultipartFile ngoDoc = new MockMultipartFile("file", "deed.png", "image/png", TEST_PNG_BYTES);
        stats.clear();
        mockMvc.perform(multipart("/api/v1/ngos/me/documents")
                        .file(ngoDoc)
                        .param("documentType", "TRUST_NGO_REGISTRATION")
                        .param("submitForReview", "true")
                        .header("Authorization", "Bearer " + pendingNgoToken))
                .andExpect(status().isCreated());
        // Persistable StoredPrivateFile skips redundant pre-insert SELECT; already PENDING skips profile UPDATE
        assertThat(stats.getPrepareStatementCount()).isLessThanOrEqualTo(6);

        stats.clear();
        mockMvc.perform(get("/api/v1/workspace/sync")
                        .header("Authorization", "Bearer " + pendingNgoToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.currentUser.email").value(pendingNgoEmail.toLowerCase()))
                .andExpect(jsonPath("$.ngos[0].trustName").value("Tenkasi Seva Trust"));
        assertThat(stats.getPrepareStatementCount()).isLessThanOrEqualTo(9);

        // Login uses exact uk_users_email lookup once + 1 refresh_tokens insert
        stats.clear();
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", pendingNgoEmail.toUpperCase(),
                                "password", "StrongPass@123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value(pendingNgoEmail.toLowerCase()));
        assertThat(stats.getPrepareStatementCount()).isEqualTo(2);

        // Public summary executes as a single aggregate query
        stats.clear();
        mockMvc.perform(get("/api/v1/public/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verifiedProvidersCount").isNumber());
        assertThat(stats.getPrepareStatementCount()).isEqualTo(1);
    }

    @Test
    void workspaceSyncAndPaginatedEntityGraphsPreventNPlusOneAcrossPopulatedDonations() throws Exception {
        Statistics stats = hibernateStats();
        stats.setStatisticsEnabled(true);

        String provToken = registerVerifiedProvider(uniqueEmail("opt_prov"), "Chennai", 13.0827, 80.2707)
                .get("accessToken").asText();
        String ngoToken = registerVerifiedNgo(uniqueEmail("opt_ngo"), "Marina Seva Trust", "Chennai", 13.0527, 80.2507)
                .get("accessToken").asText();

        OffsetDateTime prep = OffsetDateTime.now(ZoneOffset.UTC).minusMinutes(20);
        OffsetDateTime bestBefore = OffsetDateTime.now(ZoneOffset.UTC).plusHours(5);

        String firstFoodId = null;
        for (int i = 1; i <= 4; i++) {
            Map<String, Object> foodReq = new LinkedHashMap<>();
            foodReq.put("title", "Batch Veg Meals #" + i);
            foodReq.put("description", "Fresh hygienic surplus lunch servings batch " + i);
            foodReq.put("foodType", "SURPLUS");
            foodReq.put("mealCategory", "LUNCH");
            foodReq.put("preparationPackagingDescription", "Sealed stainless containers");
            foodReq.put("servingMethod", "TRUST_SERVES");
            foodReq.put("servingsCount", 40 + i);
            foodReq.put("quantityUnit", "SERVINGS");
            foodReq.put("preparationDatetime", prep.toString());
            foodReq.put("bestBeforeDatetime", bestBefore.toString());
            foodReq.put("unservedHumanConsumableConfirmed", true);
            foodReq.put("districtId", districtId("Chennai"));
            foodReq.put("pickupAddress", "Campus Gate " + i + ", Chennai");
            foodReq.put("latitude", 13.0827);
            foodReq.put("longitude", 80.2707);

            MvcResult res = mockMvc.perform(post("/api/v1/donations/food")
                            .header("Authorization", "Bearer " + provToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(foodReq)))
                    .andExpect(status().isCreated())
                    .andReturn();
            if (firstFoodId == null) {
                firstFoodId = objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asText();
            }
        }

        Map<String, Object> goodsReq = Map.of(
                "title", "Dry Ration Kits",
                "description", "Sealed dry grocery packs",
                "category", "OTHER",
                "itemCondition", "NEW",
                "totalQuantity", 25,
                "quantityUnit", "SETS",
                "availabilityDate", LocalDate.now().plusDays(1).toString(),
                "districtId", districtId("Chennai"),
                "pickupAddress", "Taramani Store, Chennai"
        );
        mockMvc.perform(post("/api/v1/donations/goods")
                        .header("Authorization", "Bearer " + provToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(goodsReq)))
                .andExpect(status().isCreated());

        // Verified NGO submits a request on the first food donation
        mockMvc.perform(post("/api/v1/donations/" + firstFoodId + "/requests")
                        .header("Authorization", "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "requestedQuantity", 20,
                                "requestMessage", "Pickup van ready"
                        ))))
                .andExpect(status().isCreated());

        // Sync queries remain constant (no 2N per-donation detail loading)
        String adminJwt = adminToken();
        stats.clear();
        MvcResult adminSync = mockMvc.perform(get("/api/v1/workspace/sync")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode adminJson = objectMapper.readTree(adminSync.getResponse().getContentAsString());
        assertThat(adminJson.get("donations").size()).isGreaterThanOrEqualTo(5);
        assertThat(stats.getPrepareStatementCount()).isLessThanOrEqualTo(20);

        stats.clear();
        mockMvc.perform(get("/api/v1/workspace/sync")
                        .header("Authorization", "Bearer " + provToken))
                .andExpect(status().isOk());
        assertThat(stats.getPrepareStatementCount()).isLessThanOrEqualTo(16);

        stats.clear();
        mockMvc.perform(get("/api/v1/workspace/sync")
                        .header("Authorization", "Bearer " + ngoToken))
                .andExpect(status().isOk());
        assertThat(stats.getPrepareStatementCount()).isLessThanOrEqualTo(15);

        // Verify @EntityGraph paginated donation and admin endpoints work cleanly
        stats.clear();
        mockMvc.perform(get("/api/v1/admin/donations?page=0&size=2")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(2));
        assertThat(stats.getPrepareStatementCount()).isLessThanOrEqualTo(5);

        mockMvc.perform(get("/api/v1/admin/verifications?page=0&size=5")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/admin/requests?page=0&size=5")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/donations?page=0&size=2")
                        .header("Authorization", "Bearer " + provToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(2));

        mockMvc.perform(get("/api/v1/donations?page=0&size=2")
                        .header("Authorization", "Bearer " + ngoToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(2));
    }
}
