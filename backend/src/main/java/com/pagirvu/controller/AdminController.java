package com.pagirvu.controller;

import com.pagirvu.dto.request.ReviewNgoVerificationRequest;
import com.pagirvu.dto.request.ReviewVerificationRequest;
import com.pagirvu.dto.request.UpdateAccountStatusRequest;
import com.pagirvu.dto.response.*;
import com.pagirvu.enums.AccountStatus;
import com.pagirvu.enums.DonationType;
import com.pagirvu.enums.UserRole;
import com.pagirvu.enums.VerificationStatus;
import com.pagirvu.security.SecurityUtils;
import com.pagirvu.service.AdminService;
import com.pagirvu.service.AuditLogService;
import com.pagirvu.service.NgoService;
import com.pagirvu.service.ProviderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Administration", description = "Protected ADMIN endpoints for users, verification review, donations, deliveries, and audit logs")
public class AdminController {

    private final AdminService adminService;
    private final NgoService ngoService;
    private final ProviderService providerService;
    private final AuditLogService auditLogService;

    public AdminController(
            AdminService adminService,
            NgoService ngoService,
            ProviderService providerService,
            AuditLogService auditLogService
    ) {
        this.adminService = adminService;
        this.ngoService = ngoService;
        this.providerService = providerService;
        this.auditLogService = auditLogService;
    }

    @GetMapping("/users")
    @Operation(summary = "List registered users with optional role and account status filters")
    public ResponseEntity<PagedResponse<UserSummaryResponse>> listUsers(
            @RequestParam(required = false) UserRole role,
            @RequestParam(required = false) AccountStatus status,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(adminService.listUsers(role, status, pageable));
    }

    @PutMapping("/users/{id}/status")
    @Operation(summary = "Update user account status (ACTIVE, SUSPENDED, INACTIVE)")
    public ResponseEntity<UserSummaryResponse> updateUserAccountStatus(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateAccountStatusRequest request
    ) {
        return ResponseEntity.ok(
                adminService.updateUserAccountStatus(id, SecurityUtils.getCurrentUserId(), request)
        );
    }

    @GetMapping("/providers")
    @Operation(summary = "List all registered providers")
    public ResponseEntity<PagedResponse<ProviderProfileResponse>> listProviders(
            @RequestParam(required = false) VerificationStatus status,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(adminService.listAllProviders(status, pageable));
    }

    @GetMapping("/ngos")
    @Operation(summary = "List all registered NGOs")
    public ResponseEntity<PagedResponse<NgoProfileResponse>> listNgos(
            @RequestParam(required = false) VerificationStatus status,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(PagedResponse.of(ngoService.listNgosForAdmin(status, pageable)));
    }

    @PostMapping("/ngos/{id}/review")
    @Operation(summary = "Approve, place under review, or reject an NGO verification")
    public ResponseEntity<NgoProfileResponse> reviewNgo(
            @PathVariable UUID id,
            @Valid @RequestBody ReviewNgoVerificationRequest request
    ) {
        return ResponseEntity.ok(adminService.reviewNgoVerification(id, SecurityUtils.getCurrentUserId(), request));
    }

    @GetMapping("/verifications")
    @Operation(summary = "List provider verification applications (including Event-Based organisers and documents)")
    public ResponseEntity<PagedResponse<AdminVerificationItemResponse>> listVerifications(
            @RequestParam(required = false) VerificationStatus status,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(adminService.listProviderVerifications(status, pageable));
    }

    @PostMapping("/verifications/{id}/under-review")
    @Operation(summary = "Transition a provider verification application to UNDER_REVIEW")
    public ResponseEntity<AdminVerificationItemResponse> markUnderReview(@PathVariable UUID id) {
        return ResponseEntity.ok(adminService.markProviderUnderReview(id, SecurityUtils.getCurrentUserId()));
    }

    @PostMapping("/verifications/{id}/approve")
    @Operation(summary = "Approve a provider verification application and its pending/under-review documents")
    public ResponseEntity<AdminVerificationItemResponse> approveVerification(
            @PathVariable UUID id,
            @Valid @RequestBody(required = false) ReviewVerificationRequest request
    ) {
        return ResponseEntity.ok(
                adminService.approveProviderVerification(id, SecurityUtils.getCurrentUserId(), request)
        );
    }

    @PostMapping("/verifications/{id}/reject")
    @Operation(summary = "Reject a provider verification application with a mandatory rejection reason")
    public ResponseEntity<AdminVerificationItemResponse> rejectVerification(
            @PathVariable UUID id,
            @Valid @RequestBody ReviewVerificationRequest request
    ) {
        return ResponseEntity.ok(
                adminService.rejectProviderVerification(id, SecurityUtils.getCurrentUserId(), request)
        );
    }

    @GetMapping("/verifications/documents/{documentId}/download")
    @Operation(summary = "Securely view or download a verification document as an ADMIN")
    public ResponseEntity<Resource> downloadVerificationDocument(@PathVariable UUID documentId) {
        ProviderService.DocumentDownload download =
                providerService.loadPrivateDocument(documentId, SecurityUtils.getCurrentPrincipal());

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(download.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(download.filename()).build().toString())
                .body(download.resource());
    }

    @GetMapping("/donations")
    @Operation(summary = "List all Food and Goods donations across the platform")
    public ResponseEntity<PagedResponse<DonationResponse>> listAllDonations(
            @RequestParam(required = false) DonationType type,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(adminService.listAllDonations(type, pageable));
    }

    @GetMapping("/requests")
    @Operation(summary = "Monitor all NGO donation requests across the platform")
    public ResponseEntity<PagedResponse<DonationRequestResponse>> listAllRequests(
            @PageableDefault(size = 20, sort = "requestedAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(adminService.listAllRequests(pageable));
    }

    @GetMapping("/deliveries")
    @Operation(summary = "Monitor all delivery records across the platform")
    public ResponseEntity<PagedResponse<DeliveryResponse>> listAllDeliveries(
            @PageableDefault(size = 20, sort = "updatedAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(adminService.listAllDeliveries(pageable));
    }

    @GetMapping("/audit-logs")
    @Operation(summary = "Inspect platform audit logs")
    public ResponseEntity<PagedResponse<AuditLogResponse>> listAuditLogs(
            @RequestParam(required = false) UUID actorUserId,
            @PageableDefault(size = 30, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(auditLogService.getAuditLogs(actorUserId, pageable));
    }
}
