package com.pagirvu.integration;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class RequestAllocationAndDeliveryIntegrationTest extends BaseIntegrationTest {

    @Test
    void fullFoodRequestAllocationAndDeliveryTransitionLifecycle() throws Exception {
        String providerToken = registerVerifiedProvider(uniqueEmail("req_prov"), "Chennai", 13.0827, 80.2707)
                .get("accessToken").asText();
        String ngo1Token = registerVerifiedNgo(uniqueEmail("req_ngo1"), "Anbu Illam Trust", "Chennai", 13.0604, 80.2496)
                .get("accessToken").asText();
        String ngo2Token = registerVerifiedNgo(uniqueEmail("req_ngo2"), "Karunalaya Trust", "Chengalpattu", 12.6819, 79.9888)
                .get("accessToken").asText();

        Map<String, Object> foodReq = new LinkedHashMap<>();
        foodReq.put("title", "Corporate Cafeteria Meal Boxes");
        foodReq.put("description", "Unused hot meals sealed individually");
        foodReq.put("foodType", "PLANNED");
        foodReq.put("mealCategory", "DINNER");
        foodReq.put("preparationPackagingDescription", "Individual recyclable bento meal boxes");
        foodReq.put("servingMethod", "INDIVIDUALLY_PACKED");
        foodReq.put("servingsCount", 100);
        foodReq.put("preparationDatetime", OffsetDateTime.now(ZoneOffset.UTC).minusMinutes(30).toString());
        foodReq.put("bestBeforeDatetime", OffsetDateTime.now(ZoneOffset.UTC).plusHours(6).toString());
        foodReq.put("unservedHumanConsumableConfirmed", true);
        foodReq.put("districtId", districtId("Chennai"));
        foodReq.put("pickupAddress", "Guindy IT Park, Chennai");
        foodReq.put("latitude", 13.0067);
        foodReq.put("longitude", 80.2206);
        foodReq.put("allowCrossDistrict", true);
        foodReq.put("maxTransportDistanceKm", 60);

        MvcResult foodRes = mockMvc.perform(post("/api/v1/donations/food")
                        .header("Authorization", "Bearer " + providerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(foodReq)))
                .andExpect(status().isCreated())
                .andReturn();
        String donationId = objectMapper.readTree(foodRes.getResponse().getContentAsString()).get("id").asText();

        // NGO 1 requests 40 servings
        MvcResult r1Res = mockMvc.perform(post("/api/v1/donations/" + donationId + "/requests")
                        .header("Authorization", "Bearer " + ngo1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "requestedQuantity", 40,
                                "requestMessage", "Can pick up within 30 minutes"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.distanceInfo.distanceAvailable").value(true))
                .andReturn();
        String req1Id = objectMapper.readTree(r1Res.getResponse().getContentAsString()).get("id").asText();

        // Duplicate request from NGO 1 fails with 409 Conflict
        mockMvc.perform(post("/api/v1/donations/" + donationId + "/requests")
                        .header("Authorization", "Bearer " + ngo1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "requestedQuantity", 10,
                                "requestMessage", "Second duplicate try"))))
                .andExpect(status().isConflict());

        // Provider accepts NGO 1 request (40 allocated -> 60 remaining)
        MvcResult accept1Res = mockMvc.perform(post("/api/v1/requests/" + req1Id + "/accept")
                        .header("Authorization", "Bearer " + providerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "responseMessage", "Approved 40 packs",
                                "pickupContact", "Security Gate B +919840099999"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.requestStatus").value("ACCEPTED"))
                .andExpect(jsonPath("$.deliveryStatus").value("SCHEDULED"))
                .andReturn();
        String deliveryId = objectMapper.readTree(accept1Res.getResponse().getContentAsString())
                .get("deliveryId").asText();

        // Check remaining servings decremented cleanly to 60
        mockMvc.perform(get("/api/v1/donations/" + donationId)
                        .header("Authorization", "Bearer " + providerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.foodDetails.remainingServings").value(60));

        // NGO 2 requests more than 60 remaining -> rejected cleanly
        mockMvc.perform(post("/api/v1/donations/" + donationId + "/requests")
                        .header("Authorization", "Bearer " + ngo2Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("requestedQuantity", 70))))
                .andExpect(status().isBadRequest());

        // Delivery status progression: SCHEDULED -> PICKED_UP -> DELIVERED -> COMPLETED
        mockMvc.perform(put("/api/v1/deliveries/" + deliveryId + "/status")
                        .header("Authorization", "Bearer " + ngo1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "deliveryStatus", "PICKED_UP",
                                "deliveryNotes", "Collected in insulated boxes"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deliveryStatus").value("PICKED_UP"));

        // Non-participant NGO 2 cannot tamper with NGO 1 delivery
        mockMvc.perform(put("/api/v1/deliveries/" + deliveryId + "/status")
                        .header("Authorization", "Bearer " + ngo2Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("deliveryStatus", "DELIVERED"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/v1/deliveries/" + deliveryId + "/status")
                        .header("Authorization", "Bearer " + ngo1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("deliveryStatus", "DELIVERED"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deliveryStatus").value("DELIVERED"));

        mockMvc.perform(put("/api/v1/deliveries/" + deliveryId + "/status")
                        .header("Authorization", "Bearer " + providerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("deliveryStatus", "COMPLETED"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deliveryStatus").value("COMPLETED"));

        // Invalid backward transition COMPLETED -> SCHEDULED fails
        mockMvc.perform(put("/api/v1/deliveries/" + deliveryId + "/status")
                        .header("Authorization", "Bearer " + providerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("deliveryStatus", "SCHEDULED"))))
                .andExpect(status().isBadRequest());

        // NGO 2 creates request for 60, then cancels -> request becomes CANCELLED
        MvcResult r2Res = mockMvc.perform(post("/api/v1/donations/" + donationId + "/requests")
                        .header("Authorization", "Bearer " + ngo2Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("requestedQuantity", 60))))
                .andExpect(status().isCreated())
                .andReturn();
        String req2Id = objectMapper.readTree(r2Res.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(post("/api/v1/requests/" + req2Id + "/cancel")
                        .header("Authorization", "Bearer " + ngo2Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.requestStatus").value("CANCELLED"));
    }
}
