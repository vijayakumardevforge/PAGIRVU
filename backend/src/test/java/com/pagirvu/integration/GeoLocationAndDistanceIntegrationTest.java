package com.pagirvu.integration;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import tools.jackson.databind.JsonNode;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class GeoLocationAndDistanceIntegrationTest extends BaseIntegrationTest {

    @Test
    void preservesAndClearsOrgCoordinatesSafelyAndMatchesExactPinCrossDistrictRadius() throws Exception {
        // Provider on Chennai southern border (Tambaram area: 12.9249, 80.1000)
        JsonNode providerAuth = registerVerifiedProvider(
                uniqueEmail("geo.provider"),
                "Chennai",
                12.9249,
                80.1000
        );
        String providerToken = providerAuth.get("accessToken").asText();

        // NGO on Chengalpattu northern border (Perungalathur/Vandalur area: 12.8900, 80.0800)
        // Straight-line distance is ~4.45 km even though Chennai <-> Chengalpattu district centers are ~54 km apart!
        JsonNode ngoAuth = registerVerifiedNgo(
                uniqueEmail("geo.ngo"),
                "Border Care Trust",
                "Chengalpattu",
                12.8900,
                80.0800
        );
        String ngoToken = ngoAuth.get("accessToken").asText();

        // NGO non-sensitive profile update WITHOUT passing latitude/longitude must preserve existing pinned coordinates and keep VERIFIED status
        Map<String, Object> ngoUpdateWithoutCoords = new LinkedHashMap<>();
        ngoUpdateWithoutCoords.put("trustName", "Border Care Trust");
        ngoUpdateWithoutCoords.put("contactPerson", "Selvamani D");
        ngoUpdateWithoutCoords.put("contactEmail", uniqueEmail("contact.ngo"));
        ngoUpdateWithoutCoords.put("contactPhone", "+919840866778");
        ngoUpdateWithoutCoords.put("address", "Main Road, Chengalpattu");
        ngoUpdateWithoutCoords.put("registrationDetails", "TN-TRUST-2026-001");

        mockMvc.perform(put("/api/v1/ngos/me")
                        .header("Authorization", "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(ngoUpdateWithoutCoords)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.latitude").value(12.8900))
                .andExpect(jsonPath("$.longitude").value(80.0800));

        // Publish cross-district food donation with 10 km transport limit and food pin in Tambaram
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.ofHoursMinutes(5, 30));
        Map<String, Object> foodPayload = new LinkedHashMap<>();
        foodPayload.put("title", "Border Venue Lunch Meals");
        foodPayload.put("description", "Freshly prepared vegetarian meals packed for immediate distribution");
        foodPayload.put("foodType", "SURPLUS");
        foodPayload.put("mealCategory", "LUNCH");
        foodPayload.put("preparationPackagingDescription", "Packed in insulated stainless vessels");
        foodPayload.put("servingMethod", "READY_TO_SERVE");
        foodPayload.put("servingsCount", 60);
        foodPayload.put("quantityUnit", "SERVINGS");
        foodPayload.put("preparationDatetime", now.minusMinutes(20).toString());
        foodPayload.put("bestBeforeDatetime", now.plusHours(4).toString());
        foodPayload.put("unservedHumanConsumableConfirmed", true);
        foodPayload.put("districtId", districtId("Chennai"));
        foodPayload.put("pickupAddress", "West Tambaram Hall, Chennai");
        foodPayload.put("latitude", 12.9249);
        foodPayload.put("longitude", 80.1000);
        foodPayload.put("allowCrossDistrict", true);
        foodPayload.put("maxTransportDistanceKm", 10);

        String foodJson = mockMvc.perform(post("/api/v1/donations/food")
                        .header("Authorization", "Bearer " + providerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(foodPayload)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.latitude").value(12.9249))
                .andExpect(jsonPath("$.longitude").value(80.1000))
                .andReturn().getResponse().getContentAsString();
        String foodId = objectMapper.readTree(foodJson).get("id").asText();

        // NGO in Chengalpattu (~4.45 km away by exact GPS) MUST see this 10 km food listing in workspace sync
        JsonNode ngoSync = objectMapper.readTree(
                mockMvc.perform(get("/api/v1/workspace/sync")
                                .header("Authorization", "Bearer " + ngoToken))
                        .andExpect(status().isOk())
                        .andReturn().getResponse().getContentAsString()
        );
        assertThat(ngoSync.get("donations")).anySatisfy(d -> {
            assertThat(d.get("id").asText()).isEqualTo(foodId);
            assertThat(d.get("distanceInfo").get("distanceAvailable").asBoolean()).isTrue();
            assertThat(d.get("distanceInfo").get("approximateDistanceKm").asDouble()).isBetween(3.5, 5.5);
        });

        // Reject partial coordinate pair (latitude without longitude)
        Map<String, Object> badPair = new LinkedHashMap<>(ngoUpdateWithoutCoords);
        badPair.put("latitude", 12.91);
        mockMvc.perform(put("/api/v1/ngos/me")
                        .header("Authorization", "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(badPair)))
                .andExpect(status().isBadRequest());

        // Clear NGO coordinates explicitly -> falls back to district centers (~54 km > 10 km), so food is excluded!
        Map<String, Object> clearNgo = new LinkedHashMap<>(ngoUpdateWithoutCoords);
        clearNgo.put("clearCoordinates", true);
        mockMvc.perform(put("/api/v1/ngos/me")
                        .header("Authorization", "Bearer " + ngoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(clearNgo)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.latitude").doesNotExist())
                .andExpect(jsonPath("$.longitude").doesNotExist());

        JsonNode ngoSyncAfterClear = objectMapper.readTree(
                mockMvc.perform(get("/api/v1/workspace/sync")
                                .header("Authorization", "Bearer " + ngoToken))
                        .andExpect(status().isOk())
                        .andReturn().getResponse().getContentAsString()
        );
        assertThat(ngoSyncAfterClear.get("donations")).noneMatch(d -> d.get("id").asText().equals(foodId));
    }
}
