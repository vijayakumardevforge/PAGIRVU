package com.pagirvu.controller;

import com.pagirvu.dto.request.ProposeRevisionRequest;
import com.pagirvu.dto.request.RespondDonationRequestDto;
import com.pagirvu.dto.response.DonationRequestResponse;
import com.pagirvu.dto.response.PagedResponse;
import com.pagirvu.enums.UserRole;
import com.pagirvu.security.AuthenticatedUser;
import com.pagirvu.security.SecurityUtils;
import com.pagirvu.service.AdminService;
import com.pagirvu.service.DonationRequestService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/requests")
@Tag(name = "Donation Requests", description = "NGO request lifecycle: view, accept, reject, and cancel")
public class RequestController {

    private final DonationRequestService requestService;
    private final AdminService adminService;

    public RequestController(DonationRequestService requestService, AdminService adminService) {
        this.requestService = requestService;
        this.adminService = adminService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('NGO', 'ADMIN', 'MANAGER_OWNER')")
    @Operation(summary = "List requests for the authenticated NGO (or all requests for ADMIN/MANAGER_OWNER)")
    public ResponseEntity<PagedResponse<DonationRequestResponse>> listRequests(
            @PageableDefault(size = 20, sort = "requestedAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        AuthenticatedUser principal = SecurityUtils.getCurrentPrincipal();
        if (principal.getRole() == UserRole.ADMIN || principal.getRole() == UserRole.MANAGER_OWNER) {
            return ResponseEntity.ok(adminService.listAllRequests(pageable));
        }
        return ResponseEntity.ok(requestService.getMyNgoRequests(principal.getId(), pageable));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get a donation request by ID (participant or ADMIN)")
    public ResponseEntity<DonationRequestResponse> getRequestById(@PathVariable UUID id) {
        return ResponseEntity.ok(requestService.getRequestById(id, SecurityUtils.getCurrentPrincipal()));
    }

    @PostMapping("/{id}/accept")
    @PreAuthorize("hasRole('PROVIDER')")
    @Operation(summary = "Accept a pending NGO request and atomically allocate quantity")
    public ResponseEntity<DonationRequestResponse> acceptRequest(
            @PathVariable UUID id,
            @Valid @RequestBody(required = false) RespondDonationRequestDto request
    ) {
        return ResponseEntity.ok(requestService.acceptRequest(id, SecurityUtils.getCurrentUserId(), request));
    }

    @PostMapping("/{id}/reject")
    @PreAuthorize("hasRole('PROVIDER')")
    @Operation(summary = "Reject a pending NGO request")
    public ResponseEntity<DonationRequestResponse> rejectRequest(
            @PathVariable UUID id,
            @Valid @RequestBody(required = false) RespondDonationRequestDto request
    ) {
        return ResponseEntity.ok(requestService.rejectRequest(id, SecurityUtils.getCurrentUserId(), request));
    }

    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasRole('NGO')")
    @Operation(summary = "Cancel an NGO's own donation request (and restore unpicked allocation if previously accepted)")
    public ResponseEntity<DonationRequestResponse> cancelRequest(@PathVariable UUID id) {
        return ResponseEntity.ok(requestService.cancelRequest(id, SecurityUtils.getCurrentUserId()));
    }

    @PostMapping("/{id}/propose-revision")
    @PreAuthorize("hasRole('PROVIDER')")
    @Operation(summary = "Provider proposes a revised quantity on a pending NGO request")
    public ResponseEntity<DonationRequestResponse> proposeRevision(
            @PathVariable UUID id,
            @Valid @RequestBody ProposeRevisionRequest request
    ) {
        return ResponseEntity.ok(requestService.proposeRevision(id, SecurityUtils.getCurrentUserId(), request));
    }

    @PostMapping("/{id}/ngo-accept")
    @PreAuthorize("hasRole('NGO')")
    @Operation(summary = "NGO accepts a provider-initiated response or revised quantity proposal")
    public ResponseEntity<DonationRequestResponse> ngoAcceptProposal(
            @PathVariable UUID id,
            @Valid @RequestBody(required = false) RespondDonationRequestDto request
    ) {
        return ResponseEntity.ok(requestService.ngoAcceptProposal(id, SecurityUtils.getCurrentUserId(), request));
    }

    @PostMapping("/{id}/ngo-reject")
    @PreAuthorize("hasRole('NGO')")
    @Operation(summary = "NGO rejects a provider-initiated response or revised quantity proposal")
    public ResponseEntity<DonationRequestResponse> ngoRejectProposal(
            @PathVariable UUID id,
            @Valid @RequestBody(required = false) RespondDonationRequestDto request
    ) {
        return ResponseEntity.ok(requestService.ngoRejectProposal(id, SecurityUtils.getCurrentUserId(), request));
    }
}
