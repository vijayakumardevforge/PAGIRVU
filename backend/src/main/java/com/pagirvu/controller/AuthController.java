package com.pagirvu.controller;

import com.pagirvu.dto.request.*;
import com.pagirvu.dto.response.AuthResponse;
import com.pagirvu.dto.response.GoogleAuthResponse;
import com.pagirvu.dto.response.PasswordResetActionResponse;
import com.pagirvu.dto.response.UserSummaryResponse;
import com.pagirvu.dto.response.VerifyEmailOtpResponse;
import com.pagirvu.security.SecurityUtils;
import com.pagirvu.service.AuthService;
import com.pagirvu.service.PasswordResetService;
import com.pagirvu.service.RegistrationEmailOtpService;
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
    private final PasswordResetService passwordResetService;
    private final RegistrationEmailOtpService registrationEmailOtpService;

    public AuthController(
            AuthService authService,
            PasswordResetService passwordResetService,
            RegistrationEmailOtpService registrationEmailOtpService
    ) {
        this.authService = authService;
        this.passwordResetService = passwordResetService;
        this.registrationEmailOtpService = registrationEmailOtpService;
    }

    @PostMapping("/register/send-email-otp")
    @Operation(summary = "Send a 6-digit verification code to a new registration email")
    public ResponseEntity<PasswordResetActionResponse> sendRegistrationEmailOtp(
            @Valid @RequestBody SendEmailOtpRequest request
    ) {
        return ResponseEntity.ok(registrationEmailOtpService.sendVerificationOtp(request));
    }

    @PostMapping("/register/verify-email-otp")
    @Operation(summary = "Verify the 6-digit registration OTP and obtain a short-lived registration verification token")
    public ResponseEntity<VerifyEmailOtpResponse> verifyRegistrationEmailOtp(
            @Valid @RequestBody VerifyEmailOtpRequest request
    ) {
        return ResponseEntity.ok(registrationEmailOtpService.verifyRegistrationOtp(request));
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

    @PostMapping("/google")
    @Operation(summary = "Authenticate via Google ID token (logs in existing accounts or returns Gmail prefill for new signup)")
    public ResponseEntity<GoogleAuthResponse> loginWithGoogle(@Valid @RequestBody GoogleLoginRequest request) {
        return ResponseEntity.ok(authService.authenticateWithGoogle(request));
    }

    @PostMapping("/forgot-password")
    @Operation(summary = "Request a password reset email link (always returns generic confirmation)")
    public ResponseEntity<PasswordResetActionResponse> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        return ResponseEntity.ok(passwordResetService.requestPasswordReset(request));
    }

    @PostMapping("/reset-password")
    @Operation(summary = "Complete password reset using a valid single-use email reset token")
    public ResponseEntity<PasswordResetActionResponse> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        return ResponseEntity.ok(passwordResetService.resetPassword(request));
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
