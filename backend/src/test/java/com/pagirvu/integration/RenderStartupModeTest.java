package com.pagirvu.integration;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "spring.main.lazy-initialization=true",
        "spring.data.jpa.repositories.bootstrap-mode=lazy",
        "springdoc.api-docs.enabled=false",
        "springdoc.swagger-ui.enabled=false"
})
class RenderStartupModeTest {

    @LocalServerPort
    private int port;

    @Test
    void healthEndpointRespondsOkUnderRenderDeferredLazyStartup() throws Exception {
        HttpClient client = HttpClient.newHttpClient();

        HttpRequest healthGet = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + "/api/v1/public/health"))
                .GET()
                .build();
        HttpResponse<String> healthGetRes = client.send(healthGet, HttpResponse.BodyHandlers.ofString());
        assertThat(healthGetRes.statusCode()).isEqualTo(200);
        assertThat(healthGetRes.body()).contains("\"status\":\"UP\"");

        HttpRequest healthHead = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + "/api/v1/public/health"))
                .method("HEAD", HttpRequest.BodyPublishers.noBody())
                .build();
        HttpResponse<Void> healthHeadRes = client.send(healthHead, HttpResponse.BodyHandlers.discarding());
        assertThat(healthHeadRes.statusCode()).isEqualTo(200);

        HttpRequest rootGet = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + "/"))
                .GET()
                .build();
        HttpResponse<String> rootGetRes = client.send(rootGet, HttpResponse.BodyHandlers.ofString());
        assertThat(rootGetRes.statusCode()).isEqualTo(200);
        assertThat(rootGetRes.body()).contains("\"status\":\"UP\"");

        HttpRequest rootHead = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + "/"))
                .method("HEAD", HttpRequest.BodyPublishers.noBody())
                .build();
        HttpResponse<Void> rootHeadRes = client.send(rootHead, HttpResponse.BodyHandlers.discarding());
        assertThat(rootHeadRes.statusCode()).isEqualTo(200);

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + "/api/v1/public/summary"))
                .GET()
                .build();

        HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.body()).contains("verifiedProvidersCount");
    }
}
