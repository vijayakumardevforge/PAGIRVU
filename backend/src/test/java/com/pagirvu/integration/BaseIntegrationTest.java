package com.pagirvu.integration;

import com.pagirvu.entity.District;
import com.pagirvu.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
public abstract class BaseIntegrationTest {

    protected static final byte[] TEST_PNG_BYTES = Base64.getDecoder().decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
    );

    @Autowired
    protected MockMvc mockMvc;

    @Autowired
    protected ObjectMapper objectMapper;

    @Autowired
    protected DistrictRepository districtRepository;

    @Autowired
    protected UserRepository userRepository;

    @Autowired
    protected ProviderProfileRepository providerProfileRepository;

    @Autowired
    protected NgoProfileRepository ngoProfileRepository;

    @Autowired
    protected NgoPaymentDetailsRepository ngoPaymentDetailsRepository;

    @Autowired
    protected AuditLogRepository auditLogRepository;

    protected String uniqueEmail(String prefix) {
        return prefix + "." + UUID.randomUUID().toString().substring(0, 8) + "@pagirvu.demo";
    }

    protected UUID districtId(String name) {
        District d = districtRepository.findByDistrictNameIgnoreCase(name)
                .orElseThrow(() -> new IllegalStateException("Missing seeded district: " + name));
        return d.getId();
    }

    protected JsonNode registerRegularProvider(
            String email, String districtName, Double lat, Double lon
    ) throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("fullName", "Senthil Nathan");
        body.put("email", email);
        body.put("phoneNumber", "+919840012345");
        body.put("password", "StrongPass@123");
        body.put("providerClassification", "REGULAR");
        body.put("offersFood", true);
        body.put("offersGoods", true);
        body.put("providerName", "Tidel Park Kitchen " + UUID.randomUUID().toString().substring(0, 4));
        body.put("registrationNumber", "TN-REG-" + UUID.randomUUID().toString().substring(0, 6));
        body.put("contactEmail", email);
        body.put("contactPhone", "+919840012345");
        body.put("districtId", districtId(districtName));
        body.put("address", "Rajiv Gandhi Salai, " + districtName);
        if (lat != null) body.put("latitude", lat);
        if (lon != null) body.put("longitude", lon);

        MvcResult result = mockMvc.perform(post("/api/v1/auth/register/provider")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    protected JsonNode registerVerifiedProvider(
            String email, String districtName, Double lat, Double lon
    ) throws Exception {
        JsonNode authNode = registerRegularProvider(email, districtName, lat, lon);
        String token = authNode.get("accessToken").asText();
        String providerId = objectMapper.readTree(
                mockMvc.perform(get("/api/v1/providers/me")
                                .header("Authorization", "Bearer " + token))
                        .andExpect(status().isOk())
                        .andReturn().getResponse().getContentAsString()
        ).get("id").asText();
        MockMultipartFile doc = new MockMultipartFile("file", "reg.png", "image/png", TEST_PNG_BYTES);
        mockMvc.perform(multipart("/api/v1/providers/me/documents")
                        .file(doc)
                        .param("documentType", "ORG_REGISTRATION")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/v1/admin/verifications/" + providerId + "/approve")
                        .header("Authorization", "Bearer " + adminToken()))
                .andExpect(status().isOk());
        return authNode;
    }

    protected JsonNode registerNgo(
            String email, String trustName, String districtName, Double lat, Double lon
    ) throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("fullName", "Selvamani D");
        body.put("email", email);
        body.put("phoneNumber", "+919840866778");
        body.put("password", "StrongPass@123");
        body.put("trustName", trustName);
        body.put("contactPerson", "Selvamani D");
        body.put("contactEmail", email);
        body.put("contactPhone", "+919840866778");
        body.put("districtId", districtId(districtName));
        body.put("address", "Main Road, " + districtName);
        if (lat != null) body.put("latitude", lat);
        if (lon != null) body.put("longitude", lon);
        body.put("registrationDetails", "TN-TRUST-2026-001");

        MvcResult result = mockMvc.perform(post("/api/v1/auth/register/ngo")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    protected JsonNode registerVerifiedNgo(
            String email, String trustName, String districtName, Double lat, Double lon
    ) throws Exception {
        JsonNode authNode = registerNgo(email, trustName, districtName, lat, lon);
        String token = authNode.get("accessToken").asText();
        String ngoId = objectMapper.readTree(
                mockMvc.perform(get("/api/v1/ngos/me")
                                .header("Authorization", "Bearer " + token))
                        .andExpect(status().isOk())
                        .andReturn().getResponse().getContentAsString()
        ).get("id").asText();
        MockMultipartFile doc = new MockMultipartFile("file", "trust.png", "image/png", TEST_PNG_BYTES);
        mockMvc.perform(multipart("/api/v1/ngos/me/documents")
                        .file(doc)
                        .param("documentType", "TRUST_NGO_REGISTRATION")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/v1/admin/ngos/" + ngoId + "/review")
                        .header("Authorization", "Bearer " + adminToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "verificationStatus", "VERIFIED"))))
                .andExpect(status().isOk());
        return authNode;
    }

    protected String loginAndGetToken(String email, String password) throws Exception {
        Map<String, String> login = Map.of("email", email, "password", password);
        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(login)))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).get("accessToken").asText();
    }

    protected String adminToken() throws Exception {
        return loginAndGetToken("admin.test@pagirvu.demo", "AdminTest@2026");
    }
}
