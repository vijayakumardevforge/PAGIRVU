package com.pagirvu.controller;

import com.pagirvu.dto.response.PublicAuthConfigResponse;
import com.pagirvu.security.GoogleTokenVerifier;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/public")
@Tag(name = "Authentication Config", description = "Public sign-in capability flags for the portal")
public class PublicAuthConfigController {

    private final GoogleTokenVerifier googleTokenVerifier;

    public PublicAuthConfigController(GoogleTokenVerifier googleTokenVerifier) {
        this.googleTokenVerifier = googleTokenVerifier;
    }

    @GetMapping("/auth-config")
    @Operation(summary = "Return public OAuth configuration (e.g., whether Google Sign-In is enabled)")
    public ResponseEntity<PublicAuthConfigResponse> getAuthConfig() {
        return ResponseEntity.ok(new PublicAuthConfigResponse(
                googleTokenVerifier.isConfigured(),
                googleTokenVerifier.getClientId()
        ));
    }
}
