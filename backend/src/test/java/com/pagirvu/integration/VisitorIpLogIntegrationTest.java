package com.pagirvu.integration;

import com.pagirvu.entity.VisitorIpLog;
import com.pagirvu.repository.VisitorIpLogRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class VisitorIpLogIntegrationTest extends BaseIntegrationTest {

    private static final String CHROME_ANDROID_REDUCED_UA =
            "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";

    private static final String IPHONE_SAFARI_UA =
            "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";

    private static final String WINDOWS_CHROME_UA =
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

    @Autowired
    private VisitorIpLogRepository visitorIpLogRepository;

    @BeforeEach
    void clearVisitorLogs() {
        visitorIpLogRepository.deleteAll();
    }

    @Test
    void deduplicatesSameIpAndDeviceWhileAddingDifferentIpsAndDifferentMobilesOnSameIp() throws Exception {
        // 1. First mobile visits over Wi-Fi IP 203.0.113.10
        String samsungBody = objectMapper.writeValueAsString(Map.of(
                "model", "SM-S918B",
                "platform", "Android",
                "platformVersion", "14.0.0",
                "mobile", true,
                "browser", "Chrome",
                "browserVersion", "131",
                "screenResolution", "384x854"
        ));
        mockMvc.perform(post("/api/v1/public/visit")
                        .header("X-Forwarded-For", "203.0.113.10, 10.0.0.5")
                        .header("User-Agent", CHROME_ANDROID_REDUCED_UA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(samsungBody))
                .andExpect(status().isNoContent());

        assertThat(visitorIpLogRepository.count()).isEqualTo(1);

        // 2. Exact same IP + same mobile revisits -> must NOT add a duplicate row
        mockMvc.perform(post("/api/v1/public/visit")
                        .header("X-Forwarded-For", "203.0.113.10")
                        .header("User-Agent", CHROME_ANDROID_REDUCED_UA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(samsungBody))
                .andExpect(status().isNoContent());

        assertThat(visitorIpLogRepository.count()).isEqualTo(1);

        // 3. Different mobile (OnePlus CPH2493) on the SAME Wi-Fi IP -> MUST add a new row
        String onePlusBody = objectMapper.writeValueAsString(Map.of(
                "model", "CPH2493",
                "platform", "Android",
                "platformVersion", "14",
                "mobile", true,
                "browser", "Chrome",
                "browserVersion", "131",
                "screenResolution", "412x915"
        ));
        mockMvc.perform(post("/api/v1/public/visit")
                        .header("X-Forwarded-For", "203.0.113.10")
                        .header("User-Agent", CHROME_ANDROID_REDUCED_UA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(onePlusBody))
                .andExpect(status().isNoContent());

        assertThat(visitorIpLogRepository.count()).isEqualTo(2);

        // 4. Two different iPhones on the SAME Wi-Fi IP -> each gets a row; repeating same iPhone does not duplicate
        String iphone15Body = objectMapper.writeValueAsString(Map.of(
                "mobile", true,
                "screenResolution", "393x852"
        ));
        String iphoneProMaxBody = objectMapper.writeValueAsString(Map.of(
                "mobile", true,
                "screenResolution", "430x932"
        ));
        mockMvc.perform(post("/api/v1/public/visit")
                        .header("CF-Connecting-IP", "203.0.113.10")
                        .header("User-Agent", IPHONE_SAFARI_UA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(iphone15Body))
                .andExpect(status().isNoContent());
        mockMvc.perform(post("/api/v1/public/visit")
                        .header("CF-Connecting-IP", "203.0.113.10")
                        .header("User-Agent", IPHONE_SAFARI_UA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(iphone15Body))
                .andExpect(status().isNoContent());
        mockMvc.perform(post("/api/v1/public/visit")
                        .header("CF-Connecting-IP", "203.0.113.10")
                        .header("User-Agent", IPHONE_SAFARI_UA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(iphoneProMaxBody))
                .andExpect(status().isNoContent());

        assertThat(visitorIpLogRepository.count()).isEqualTo(4);

        // 5. Same Samsung phone moves to 5G mobile data (different IP 49.37.88.99) -> MUST add a new row
        mockMvc.perform(post("/api/v1/public/visit")
                        .header("X-Forwarded-For", "49.37.88.99")
                        .header("User-Agent", CHROME_ANDROID_REDUCED_UA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(samsungBody))
                .andExpect(status().isNoContent());

        assertThat(visitorIpLogRepository.count()).isEqualTo(5);

        // 6. Verify stored fields and automated healthcheck filtering
        mockMvc.perform(post("/api/v1/public/visit")
                        .header("X-Forwarded-For", "198.51.100.77")
                        .header("User-Agent", "Go-http-client/1.1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isNoContent());

        assertThat(visitorIpLogRepository.count()).isEqualTo(5);

        List<VisitorIpLog> allLogs = visitorIpLogRepository.findAll();
        assertThat(allLogs).extracting(VisitorIpLog::getDeviceName)
                .containsExactlyInAnyOrder(
                        "SM-S918B (Android 14 · Chrome)",
                        "CPH2493 (Android 14 · Chrome)",
                        "iPhone (iOS 18 · Safari · 393x852)",
                        "iPhone (iOS 18 · Safari · 430x932)",
                        "SM-S918B (Android 14 · Chrome)"
                );
    }

    @Test
    void normalizesLocalhostIpv6AndIpv4AndHandlesDesktopClients() throws Exception {
        String desktopBody = objectMapper.writeValueAsString(Map.of(
                "platform", "Windows",
                "platformVersion", "15.0.0",
                "mobile", false,
                "browser", "Chrome",
                "browserVersion", "131",
                "screenResolution", "1920x1080"
        ));

        mockMvc.perform(post("/api/v1/public/visit")
                        .header("User-Agent", WINDOWS_CHROME_UA)
                        .with(req -> {
                            req.setRemoteAddr("0:0:0:0:0:0:0:1");
                            return req;
                        })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(desktopBody))
                .andExpect(status().isNoContent());

        mockMvc.perform(post("/api/v1/public/visit")
                        .header("User-Agent", WINDOWS_CHROME_UA)
                        .with(req -> {
                            req.setRemoteAddr("127.0.0.1");
                            return req;
                        })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(desktopBody))
                .andExpect(status().isNoContent());

        List<VisitorIpLog> logs = visitorIpLogRepository.findAll();
        assertThat(logs).hasSize(1);
        assertThat(logs.get(0).getIpAddress()).isEqualTo("127.0.0.1");
        assertThat(logs.get(0).getDeviceName()).isEqualTo("Windows 11 PC • Chrome");
        assertThat(logs.get(0).getDeviceType()).isEqualTo("DESKTOP");
    }
}
