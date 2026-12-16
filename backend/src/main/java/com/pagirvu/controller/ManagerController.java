package com.pagirvu.controller;

import com.pagirvu.dto.request.CreateAdminRequest;
import com.pagirvu.dto.request.UpdateAccountStatusRequest;
import com.pagirvu.dto.request.UpdateAdminRequest;
import com.pagirvu.dto.response.UserSummaryResponse;
import com.pagirvu.security.SecurityUtils;
import com.pagirvu.service.ManagerService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/manager")
@PreAuthorize("hasRole('MANAGER_OWNER')")
@Tag(name = "Manager Oversight", description = "Protected MANAGER_OWNER endpoints for Admin account provisioning and oversight")
public class ManagerController {

    private final ManagerService managerService;

    public ManagerController(ManagerService managerService) {
        this.managerService = managerService;
    }

    @GetMapping("/admins")
    @Operation(summary = "List all Admin user accounts managed by Manager / Owner")
    public ResponseEntity<List<UserSummaryResponse>> listAdmins() {
        return ResponseEntity.ok(managerService.listAdminAccounts());
    }

    @PostMapping("/admins")
    @Operation(summary = "Provision a new ADMIN account with a BCrypt-hashed password")
    public ResponseEntity<UserSummaryResponse> createAdmin(@Valid @RequestBody CreateAdminRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(managerService.createAdminAccount(SecurityUtils.getCurrentUserId(), request));
    }

    @PutMapping("/admins/{id}")
    @Operation(summary = "Update an Admin account's name or phone number")
    public ResponseEntity<UserSummaryResponse> updateAdmin(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateAdminRequest request
    ) {
        return ResponseEntity.ok(
                managerService.updateAdminAccount(id, SecurityUtils.getCurrentUserId(), request)
        );
    }

    @PutMapping("/admins/{id}/status")
    @Operation(summary = "Activate or deactivate an Admin account")
    public ResponseEntity<UserSummaryResponse> updateAdminStatus(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateAccountStatusRequest request
    ) {
        return ResponseEntity.ok(
                managerService.updateAdminStatus(id, SecurityUtils.getCurrentUserId(), request)
        );
    }
}
