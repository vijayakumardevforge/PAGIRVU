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
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class FoodAndGoodsDonationIntegrationTest extends BaseIntegrationTest {

    @Test
    void validatesFoodRulesCalculatesDistanceWhenPresentAndPrioritisesSameDistrict() throws Exception {
        String providerChennaiEmail = uniqueEmail("chennai_prov");
        String providerCoimbatoreEmail = uniqueEmail("cbe_prov");
        String ngoCoimbatoreEmail = uniqueEmail("cbe_ngo");
        String ngoNoCoordsEmail = uniqueEmail("nocoords_ngo");

        String provChennaiToken = registerVerifiedProvider(providerChennaiEmail, "Chennai", 13.0827, 80.2707)
                .get("accessToken").asText();
        String provCbeToken = registerVerifiedProvider(providerCoimbatoreEmail, "Coimbatore", 11.0168, 76.9558)
                .get("accessToken").asText();
        String ngoCbeToken = registerVerifiedNgo(ngoCoimbatoreEmail, "Coimbatore Relief Trust", "Coimbatore", 11.0183, 76.9725)
                .get("accessToken").asText();
        String ngoNoCoordsToken = registerVerifiedNgo(ngoNoCoordsEmail, "No Coords Trust", "Madurai", null, null)
                .get("accessToken").asText();

        OffsetDateTime prep = OffsetDateTime.now(ZoneOffset.UTC).minusHours(1);
        OffsetDateTime bestBefore = OffsetDateTime.now(ZoneOffset.UTC).plusHours(5);

        // Reject KG food unit
        Map<String, Object> badKgFood = buildFoodPayload(
                "Rice Sacks", "KG", "INDIVIDUALLY_PACKED", null, 50, prep, bestBefore, "Chennai", 13.0827, 80.2707, true
        );
        mockMvc.perform(post("/api/v1/donations/food")
                        .header("Authorization", "Bearer " + provChennaiToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(badKgFood)))
                .andExpect(status().isBadRequest());

        // Reject OTHER serving method without description
        Map<String, Object> badOtherFood = buildFoodPayload(
                "Meals", "SERVINGS", "OTHER", "", 50, prep, bestBefore, "Chennai", 13.0827, 80.2707, true
        );
        mockMvc.perform(post("/api/v1/donations/food")
                        .header("Authorization", "Bearer " + provChennaiToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(badOtherFood)))
                .andExpect(status().isBadRequest());

        // Reject expired best-before food
        Map<String, Object> expiredFood = buildFoodPayload(
                "Old Meals", "SERVINGS", "READY_TO_SERVE", null, 50,
                OffsetDateTime.now(ZoneOffset.UTC).minusHours(4),
                OffsetDateTime.now(ZoneOffset.UTC).minusMinutes(10),
                "Chennai", 13.0827, 80.2707, true
        );
        mockMvc.perform(post("/api/v1/donations/food")
                        .header("Authorization", "Bearer " + provChennaiToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(expiredFood)))
                .andExpect(status().isBadRequest());

        // Create valid Chennai Food donation (with cross-district reach for distance detail test) & Coimbatore Food donation
        Map<String, Object> chennaiFood = buildFoodPayload(
                "Chennai Sambar Rice", "SERVINGS", "TRUST_SERVES", null, 120, prep, bestBefore,
                "Chennai", 13.0827, 80.2707, true
        );
        chennaiFood.put("allowCrossDistrict", true);
        chennaiFood.put("maxTransportDistanceKm", 500);
        MvcResult chennaiRes = mockMvc.perform(post("/api/v1/donations/food")
                        .header("Authorization", "Bearer " + provChennaiToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(chennaiFood)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.foodDetails.unit").value("SERVINGS"))
                .andReturn();
        String chennaiFoodId = objectMapper.readTree(chennaiRes.getResponse().getContentAsString()).get("id").asText();

        Map<String, Object> cbeFood = buildFoodPayload(
                "Coimbatore Millet Meals", "SERVINGS", "INDIVIDUALLY_PACKED", null, 80, prep, bestBefore,
                "Coimbatore", 11.0168, 76.9558, true
        );
        mockMvc.perform(post("/api/v1/donations/food")
                        .header("Authorization", "Bearer " + provCbeToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(cbeFood)))
                .andExpect(status().isCreated());

        // Another provider cannot edit Chennai provider's food donation (403 ownership check)
        mockMvc.perform(put("/api/v1/donations/food/" + chennaiFoodId)
                        .header("Authorization", "Bearer " + provCbeToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("title", "Hijacked Title"))))
                .andExpect(status().isForbidden());

        // Coimbatore NGO views cross-district Chennai donation with straight-line distance calculated
        MvcResult crossDistrictDetail = mockMvc.perform(get("/api/v1/donations/" + chennaiFoodId)
                        .header("Authorization", "Bearer " + ngoCbeToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.distanceInfo.distanceAvailable").value(true))
                .andExpect(jsonPath("$.distanceInfo.sameDistrict").value(false))
                .andReturn();
        double km = objectMapper.readTree(crossDistrictDetail.getResponse().getContentAsString())
                .get("distanceInfo").get("approximateDistanceKm").asDouble();
        assertThat(km).isGreaterThan(350.0);

        // Browse for Coimbatore NGO prioritises same-district Coimbatore donation first while still including Chennai
        MvcResult browseRes = mockMvc.perform(get("/api/v1/donations?type=FOOD")
                        .header("Authorization", "Bearer " + ngoCbeToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode browseItems = objectMapper.readTree(browseRes.getResponse().getContentAsString()).get("content");
        assertThat(browseItems.size()).isGreaterThanOrEqualTo(2);
        assertThat(browseItems.get(0).get("district").get("districtName").asText()).isEqualTo("Coimbatore");

        // Missing NGO coordinates -> distanceAvailable=false, no fabricated km
        mockMvc.perform(get("/api/v1/donations/" + chennaiFoodId)
                        .header("Authorization", "Bearer " + ngoNoCoordsToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.distanceInfo.distanceAvailable").value(false))
                .andExpect(jsonPath("$.distanceInfo.approximateDistanceKm").doesNotExist());
    }

    @Test
    void goodsDonationWorkflowExcludesDistanceFieldsCompletely() throws Exception {
        String provEmail = uniqueEmail("goods_prov");
        String ngoEmail = uniqueEmail("goods_ngo");
        String provToken = registerVerifiedProvider(provEmail, "Madurai", 9.9252, 78.1198).get("accessToken").asText();
        String ngoToken = registerVerifiedNgo(ngoEmail, "Madurai Trust", "Madurai", 9.9195, 78.1193).get("accessToken").asText();

        Map<String, Object> goodsPayload = Map.of(
                "title", "School Notebooks & Stationery",
                "description", "Unused ruled notebooks bundled in cartons",
                "category", "BOOKS",
                "itemCondition", "NEW",
                "totalQuantity", 50,
                "quantityUnit", "BOXES",
                "availabilityDate", LocalDate.now().plusDays(1).toString(),
                "districtId", districtId("Madurai"),
                "pickupAddress", "KK Nagar, Madurai"
        );

        MvcResult createdRes = mockMvc.perform(post("/api/v1/donations/goods")
                        .header("Authorization", "Bearer " + provToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(goodsPayload)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.donationType").value("GOODS"))
                .andExpect(jsonPath("$.goodsDetails.quantityUnit").value("BOXES"))
                .andExpect(jsonPath("$.distanceInfo").doesNotExist())
                .andExpect(jsonPath("$.latitude").doesNotExist())
                .andReturn();

        String goodsId = objectMapper.readTree(createdRes.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(get("/api/v1/donations/" + goodsId)
                        .header("Authorization", "Bearer " + ngoToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.distanceInfo").doesNotExist());

        // NGO requests Goods -> still NO distanceInfo in request response
        mockMvc.perform(post("/api/v1/donations/" + goodsId + "/requests")
                        .header("Authorization", "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "requestedQuantity", 15,
                                "requestMessage", "For rural evening study centres"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.quantityUnit").value("BOXES"))
                .andExpect(jsonPath("$.distanceInfo").doesNotExist());
    }

    @Test
    void foodCrossDistrictFilteringHidesOutOfRangeFoodFromNgoAvailableFeed() throws Exception {
        String provMaduraiToken = registerVerifiedProvider(uniqueEmail("mdu_reach_prov"), "Madurai", null, null)
                .get("accessToken").asText();
        String provChennaiToken = registerVerifiedProvider(uniqueEmail("chn_reach_prov"), "Chennai", null, null)
                .get("accessToken").asText();

        String ngoChennaiToken = registerVerifiedNgo(uniqueEmail("chn_reach_ngo"), "Chennai Care Trust", "Chennai", null, null)
                .get("accessToken").asText();
        String ngoChengalpattuToken = registerVerifiedNgo(uniqueEmail("cgl_reach_ngo"), "Chengalpattu Seva Trust", "Chengalpattu", null, null)
                .get("accessToken").asText();
        String ngoMaduraiToken = registerVerifiedNgo(uniqueEmail("mdu_reach_ngo"), "Madurai Seva Trust", "Madurai", null, null)
                .get("accessToken").asText();

        OffsetDateTime prep = OffsetDateTime.now(ZoneOffset.UTC).minusMinutes(30);
        OffsetDateTime bestBefore = OffsetDateTime.now(ZoneOffset.UTC).plusHours(5);

        // Reject allowCrossDistrict=true without maxTransportDistanceKm
        Map<String, Object> missingKmPayload = buildFoodPayload(
                "Missing Distance Limit Meals", "SERVINGS", "READY_TO_SERVE", null, 50,
                prep, bestBefore, "Chennai", 13.0827, 80.2707, true
        );
        missingKmPayload.put("allowCrossDistrict", true);
        mockMvc.perform(post("/api/v1/donations/food")
                        .header("Authorization", "Bearer " + provChennaiToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(missingKmPayload)))
                .andExpect(status().isBadRequest());

        // Madurai food defaults to Same District Only (allowCrossDistrict = false)
        Map<String, Object> maduraiSameDistOnly = buildFoodPayload(
                "Madurai Temple Lunch Only", "SERVINGS", "TRUST_SERVES", null, 100,
                prep, bestBefore, "Madurai", 9.9252, 78.1198, true
        );
        String maduraiFoodId = objectMapper.readTree(
                mockMvc.perform(post("/api/v1/donations/food")
                                .header("Authorization", "Bearer " + provMaduraiToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(maduraiSameDistOnly)))
                        .andExpect(status().isCreated())
                        .andReturn().getResponse().getContentAsString()
        ).get("id").asText();

        // Chennai food permits cross-district up to 60 km (reaches Chengalpattu ~49 km, not Madurai ~422 km)
        Map<String, Object> chennai60KmFood = buildFoodPayload(
                "Chennai Evening Dinner 60km", "SERVINGS", "INDIVIDUALLY_PACKED", null, 80,
                prep, bestBefore, "Chennai", 13.0827, 80.2707, true
        );
        chennai60KmFood.put("allowCrossDistrict", true);
        chennai60KmFood.put("maxTransportDistanceKm", 60);
        String chennai60FoodId = objectMapper.readTree(
                mockMvc.perform(post("/api/v1/donations/food")
                                .header("Authorization", "Bearer " + provChennaiToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(chennai60KmFood)))
                        .andExpect(status().isCreated())
                        .andExpect(jsonPath("$.foodDetails.allowCrossDistrict").value(true))
                        .andExpect(jsonPath("$.foodDetails.maxTransportDistanceKm").value(60))
                        .andReturn().getResponse().getContentAsString()
        ).get("id").asText();

        // Chennai NGO sees Chennai food, NEVER sees 422km Madurai food
        String chennaiSync = mockMvc.perform(get("/api/v1/workspace/sync")
                        .header("Authorization", "Bearer " + ngoChennaiToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(chennaiSync).contains(chennai60FoodId);
        assertThat(chennaiSync).doesNotContain(maduraiFoodId);

        // Chennai NGO cannot directly access or request Madurai Same-District-Only food
        mockMvc.perform(get("/api/v1/donations/" + maduraiFoodId)
                        .header("Authorization", "Bearer " + ngoChennaiToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/donations/" + maduraiFoodId + "/requests")
                        .header("Authorization", "Bearer " + ngoChennaiToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("requestedQuantity", 20))))
                .andExpect(status().isBadRequest());

        // Chengalpattu NGO (~49 km from Chennai) is within 60 km -> sees & requests Chennai food!
        String cglSync = mockMvc.perform(get("/api/v1/workspace/sync")
                        .header("Authorization", "Bearer " + ngoChengalpattuToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(cglSync).contains(chennai60FoodId);
        assertThat(cglSync).doesNotContain(maduraiFoodId);

        mockMvc.perform(post("/api/v1/donations/" + chennai60FoodId + "/requests")
                        .header("Authorization", "Bearer " + ngoChengalpattuToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("requestedQuantity", 20))))
                .andExpect(status().isCreated());

        // Chennai NGO now sees activeRequestCount >= 1 and REQUESTED status, and can STILL submit a request
        String chennaiSyncAfterReq = mockMvc.perform(get("/api/v1/workspace/sync")
                        .header("Authorization", "Bearer " + ngoChennaiToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode chennaiDonations = objectMapper.readTree(chennaiSyncAfterReq).get("donations");
        boolean foundRequestedWithCount = false;
        for (JsonNode d : chennaiDonations) {
            if (chennai60FoodId.equals(d.get("id").asText())) {
                assertThat(d.get("donationStatus").asText()).isEqualTo("REQUESTED");
                assertThat(d.get("activeRequestCount").asInt()).isEqualTo(1);
                foundRequestedWithCount = true;
            }
        }
        assertThat(foundRequestedWithCount).isTrue();

        mockMvc.perform(post("/api/v1/donations/" + chennai60FoodId + "/requests")
                        .header("Authorization", "Bearer " + ngoChennaiToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("requestedQuantity", 15))))
                .andExpect(status().isCreated());

        // Madurai NGO (~422 km from Chennai) is outside 60 km -> does NOT see Chennai food, CAN see Madurai food!
        String mduSync = mockMvc.perform(get("/api/v1/workspace/sync")
                        .header("Authorization", "Bearer " + ngoMaduraiToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(mduSync).contains(maduraiFoodId);
        assertThat(mduSync).doesNotContain(chennai60FoodId);

        mockMvc.perform(post("/api/v1/donations/" + chennai60FoodId + "/requests")
                        .header("Authorization", "Bearer " + ngoMaduraiToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("requestedQuantity", 10))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void hidesDonationsAndBlocksRequestsUntilPendingNgoIsVerifiedByAdmin() throws Exception {
        String provToken = registerVerifiedProvider(uniqueEmail("gate_prov"), "Chennai", null, null)
                .get("accessToken").asText();
        String pendingProvToken = registerRegularProvider(uniqueEmail("gate_pend_prov"), "Chennai", null, null)
                .get("accessToken").asText();
        String pendingNgoToken = registerNgo(uniqueEmail("gate_pend_ngo"), "Pending Trust", "Chennai", null, null)
                .get("accessToken").asText();

        OffsetDateTime prep = OffsetDateTime.now(ZoneOffset.UTC).minusMinutes(20);
        OffsetDateTime bestBefore = OffsetDateTime.now(ZoneOffset.UTC).plusHours(5);
        Map<String, Object> foodPayload = buildFoodPayload(
                "Pending Gate Food Packs", "SERVINGS", "INDIVIDUALLY_PACKED", null, 50,
                prep, bestBefore, "Chennai", 13.0827, 80.2707, true
        );
        String foodId = objectMapper.readTree(
                mockMvc.perform(post("/api/v1/donations/food")
                                .header("Authorization", "Bearer " + provToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(foodPayload)))
                        .andExpect(status().isCreated())
                        .andReturn().getResponse().getContentAsString()
        ).get("id").asText();

        // PENDING NGO cannot browse or inspect food donations or submit requests
        String pendingSync = mockMvc.perform(get("/api/v1/workspace/sync")
                        .header("Authorization", "Bearer " + pendingNgoToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(pendingSync).doesNotContain(foodId);

        mockMvc.perform(get("/api/v1/donations?type=FOOD")
                        .header("Authorization", "Bearer " + pendingNgoToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(0));

        mockMvc.perform(get("/api/v1/donations/" + foodId)
                        .header("Authorization", "Bearer " + pendingNgoToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/donations/" + foodId + "/requests")
                        .header("Authorization", "Bearer " + pendingNgoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("requestedQuantity", 10))))
                .andExpect(status().isForbidden());

        // PENDING Provider also sees 0 NGO requirements and cannot publish Food/Goods donations
        mockMvc.perform(get("/api/v1/requirements")
                        .header("Authorization", "Bearer " + pendingProvToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        mockMvc.perform(post("/api/v1/donations/food")
                        .header("Authorization", "Bearer " + pendingProvToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(foodPayload)))
                .andExpect(status().isForbidden());

        // Once Admin verifies the NGO (after NGO uploads a supporting document), the donation becomes visible and accessible
        MockMultipartFile ngoDoc = new MockMultipartFile("file", "trust.png", "image/png", TEST_PNG_BYTES);
        mockMvc.perform(multipart("/api/v1/ngos/me/documents")
                        .file(ngoDoc)
                        .param("documentType", "TRUST_NGO_REGISTRATION")
                        .header("Authorization", "Bearer " + pendingNgoToken))
                .andExpect(status().isCreated());

        String pendingNgoId = objectMapper.readTree(
                mockMvc.perform(get("/api/v1/ngos/me")
                                .header("Authorization", "Bearer " + pendingNgoToken))
                        .andExpect(status().isOk())
                        .andReturn().getResponse().getContentAsString()
        ).get("id").asText();

        mockMvc.perform(post("/api/v1/admin/ngos/" + pendingNgoId + "/review")
                        .header("Authorization", "Bearer " + adminToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("verificationStatus", "VERIFIED"))))
                .andExpect(status().isOk());

        String approvedSync = mockMvc.perform(get("/api/v1/workspace/sync")
                        .header("Authorization", "Bearer " + pendingNgoToken))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat(approvedSync).contains(foodId);

        mockMvc.perform(get("/api/v1/donations/" + foodId)
                        .header("Authorization", "Bearer " + pendingNgoToken))
                .andExpect(status().isOk());
    }

    private Map<String, Object> buildFoodPayload(
            String title,
            String quantityUnit,
            String servingMethod,
            String otherDesc,
            int servings,
            OffsetDateTime prep,
            OffsetDateTime bestBefore,
            String districtName,
            double lat,
            double lon,
            boolean unservedConfirmed
    ) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("title", title);
        map.put("description", "Freshly cooked unserved meals");
        map.put("foodType", "SURPLUS");
        map.put("mealCategory", "LUNCH");
        map.put("preparationPackagingDescription", "Packed cleanly in covered steel containers");
        map.put("servingMethod", servingMethod);
        if (otherDesc != null) map.put("otherServingDescription", otherDesc);
        map.put("servingsCount", servings);
        if (quantityUnit != null) map.put("quantityUnit", quantityUnit);
        map.put("preparationDatetime", prep.toString());
        map.put("bestBeforeDatetime", bestBefore.toString());
        map.put("unservedHumanConsumableConfirmed", unservedConfirmed);
        map.put("districtId", districtId(districtName));
        map.put("pickupAddress", "Industrial Campus, " + districtName);
        map.put("latitude", lat);
        map.put("longitude", lon);
        return map;
    }
}
