package com.pagirvu.controller;

import com.pagirvu.dto.request.*;
import com.pagirvu.dto.response.AuthResponse;
import com.pagirvu.dto.response.UserSummaryResponse;
import com.pagirvu.security.SecurityUtils;
import com.pagirvu.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentication", description = "Provider registration, NGO registration, JWT login, refresh, and session identity")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register/provider")
    @Operation(summary = "Register a new provider account (Regular, Event-Based, Both, or Goods-Only)")
    public ResponseEntity<AuthResponse> registerProvider(@Valid @RequestBody ProviderRegistrationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.registerProvider(request));
    }

    @PostMapping("/register/ngo")
    @Operation(summary = "Register a new NGO / Trust account with optional bank & UPI payment instructions")
    public ResponseEntity<AuthResponse> registerNgo(@Valid @RequestBody NgoRegistrationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.registerNgo(request));
    }

    @PostMapping("/login")
    @Operation(summary = "Authenticate with email and password to receive JWT access and refresh tokens")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/refresh")
    @Operation(summary = "Rotate refresh token and obtain a new JWT access token")
    public ResponseEntity<AuthResponse> refresh(@Valid @RequestBody RefreshTokenRequest request) {
        return ResponseEntity.ok(authService.refresh(request));
    }

    @PostMapping("/logout")
    @Operation(summary = "Revoke the supplied refresh token")
    public ResponseEntity<Void> logout(@Valid @RequestBody LogoutRequest request) {
        authService.logout(request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    @Operation(summary = "Get the currently authenticated user's summary from JWT security context")
    public ResponseEntity<UserSummaryResponse> getMe() {
        return ResponseEntity.ok(authService.getCurrentUser(SecurityUtils.getCurrentUserId()));
    }

    @PostMapping("/change-password")
    @Operation(summary = "Update the currently authenticated user's password")
    public ResponseEntity<Void> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        authService.changePassword(SecurityUtils.getCurrentUserId(), request);
        return ResponseEntity.noContent().build();
    }
}
