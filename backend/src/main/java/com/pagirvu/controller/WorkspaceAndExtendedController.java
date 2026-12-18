package com.pagirvu.controller;

import com.pagirvu.dto.request.*;
import com.pagirvu.dto.response.*;
import com.pagirvu.enums.DonationType;
import com.pagirvu.enums.MoneyConfirmationStatus;
import com.pagirvu.security.SecurityUtils;
import com.pagirvu.service.ExtendedWorkflowService;
import com.pagirvu.service.VisitorIpLogService;
import com.pagirvu.service.WorkspaceSyncService;
import com.pagirvu.util.IstClock;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Full-Project Workflows", description = "Requirements, distributions, direct money tracking, public stats/contact, and workspace sync")
public class WorkspaceAndExtendedController {

    private final ExtendedWorkflowService extendedService;
    private final WorkspaceSyncService workspaceSyncService;
    private final VisitorIpLogService visitorIpLogService;

    public WorkspaceAndExtendedController(
            ExtendedWorkflowService extendedService,
            WorkspaceSyncService workspaceSyncService,
            VisitorIpLogService visitorIpLogService
    ) {
        this.extendedService = extendedService;
        this.workspaceSyncService = workspaceSyncService;
        this.visitorIpLogService = visitorIpLogService;
    }

    @GetMapping("/public/health")
    @Operation(summary = "Lightweight keep-alive and health check endpoint (zero database queries; supports GET and HEAD)")
    public ResponseEntity<Map<String, String>> getPublicHealth() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "service", "pagirvu-backend",
                "timeZone", IstClock.IST_ZONE_ID
        ));
    }

    @GetMapping("/public/summary")
    @Operation(summary = "Aggregate non-sensitive platform summary counts for the landing page")
    public ResponseEntity<PublicSummaryResponse> getPublicSummary() {
        return ResponseEntity.ok(extendedService.getPublicSummary());
    }

    @GetMapping("/public/time")
    @Operation(summary = "Current backend server timestamp in Indian Standard Time (IST / Asia/Kolkata)")
    public ResponseEntity<ServerTimeResponse> getServerTimeIst() {
        var nowIst = IstClock.now();
        return ResponseEntity.ok(new ServerTimeResponse(
                nowIst.toInstant().toEpochMilli(),
                nowIst.toString(),
                nowIst.toLocalDate().toString(),
                IstClock.IST_ZONE_ID,
                "IST (UTC+05:30)"
        ));
    }

    @PostMapping("/public/contact")
    @Operation(summary = "Submit a public contact/support message persisted to PostgreSQL")
    public ResponseEntity<ContactMessageResponse> submitContact(@Valid @RequestBody CreateContactMessageRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(extendedService.submitContactMessage(request));
    }

    @PostMapping("/public/visit")
    @Operation(summary = "Silently record unique visitor IP and device entry in database only")
    public ResponseEntity<Void> recordWebsiteVisit(
            HttpServletRequest httpRequest,
            @Valid @RequestBody(required = false) RecordVisitorEntryRequest request
    ) {
        visitorIpLogService.recordVisit(httpRequest, request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/workspace/sync")
    @Operation(summary = "Synchronize the authenticated user's strictly role-scoped workspace state")
    public ResponseEntity<WorkspaceSyncResponse> syncWorkspace() {
        return ResponseEntity.ok(workspaceSyncService.syncWorkspace(SecurityUtils.getCurrentPrincipal()));
    }

    @PostMapping("/requirements")
    @PreAuthorize("hasRole('NGO')")
    @Operation(summary = "Publish an NGO Food or Goods requirement")
    public ResponseEntity<RequirementResponse> createRequirement(@Valid @RequestBody CreateRequirementRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                extendedService.createRequirement(SecurityUtils.getCurrentUserId(), request)
        );
    }

    @GetMapping("/requirements")
    @PreAuthorize("hasAnyRole('PROVIDER', 'NGO', 'ADMIN')")
    @Operation(summary = "List NGO requirements")
    public ResponseEntity<List<RequirementResponse>> listRequirements(@RequestParam(required = false) DonationType type) {
        return ResponseEntity.ok(extendedService.listRequirements(SecurityUtils.getCurrentPrincipal(), type));
    }

    @PostMapping("/requirements/{id}/close")
    @PreAuthorize("hasRole('NGO')")
    @Operation(summary = "Close an NGO requirement")
    public ResponseEntity<RequirementResponse> closeRequirement(@PathVariable UUID id) {
        return ResponseEntity.ok(extendedService.closeRequirement(id, SecurityUtils.getCurrentUserId()));
    }

    @PostMapping("/requirements/{id}/respond")
    @PreAuthorize("hasRole('PROVIDER')")
    @Operation(summary = "Provider initiates an offer response toward an NGO requirement")
    public ResponseEntity<DonationRequestResponse> respondToRequirement(
            @PathVariable UUID id,
            @Valid @RequestBody RespondToRequirementRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                extendedService.respondToRequirement(id, SecurityUtils.getCurrentUserId(), request)
        );
    }

    @PostMapping("/distributions")
    @PreAuthorize("hasRole('NGO')")
    @Operation(summary = "Record beneficiary distribution within confirmed received totals")
    public ResponseEntity<DistributionRecordResponse> createDistribution(@Valid @RequestBody CreateDistributionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                extendedService.createDistributionRecord(SecurityUtils.getCurrentUserId(), request)
        );
    }

    @GetMapping("/distributions")
    @PreAuthorize("hasAnyRole('PROVIDER', 'NGO', 'ADMIN')")
    @Operation(summary = "List beneficiary distribution records")
    public ResponseEntity<List<DistributionRecordResponse>> listDistributions() {
        return ResponseEntity.ok(extendedService.listDistributions(SecurityUtils.getCurrentPrincipal()));
    }

    @PostMapping("/money-donations")
    @PreAuthorize("hasRole('PROVIDER')")
    @Operation(summary = "Log an external direct financial contribution reference made directly to an NGO")
    public ResponseEntity<MoneyDonationResponse> recordMoney(@Valid @RequestBody CreateMoneyDonationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                extendedService.recordMoneyDonation(SecurityUtils.getCurrentUserId(), request)
        );
    }

    @GetMapping("/money-donations")
    @PreAuthorize("hasAnyRole('PROVIDER', 'NGO', 'ADMIN')")
    @Operation(summary = "List external money contribution tracking records")
    public ResponseEntity<List<MoneyDonationResponse>> listMoneyDonations() {
        return ResponseEntity.ok(extendedService.listMoneyDonations(SecurityUtils.getCurrentPrincipal()));
    }

    @PostMapping("/money-donations/{id}/confirm")
    @PreAuthorize("hasRole('NGO')")
    @Operation(summary = "NGO confirms an external direct money contribution")
    public ResponseEntity<MoneyDonationResponse> confirmMoney(
            @PathVariable UUID id,
            @Valid @RequestBody DecideMoneyDonationRequest request
    ) {
        return ResponseEntity.ok(extendedService.decideMoneyDonation(
                id, SecurityUtils.getCurrentUserId(), MoneyConfirmationStatus.CONFIRMED, request));
    }

    @PostMapping("/money-donations/{id}/dispute")
    @PreAuthorize("hasRole('NGO')")
    @Operation(summary = "NGO disputes an external direct money contribution report")
    public ResponseEntity<MoneyDonationResponse> disputeMoney(
            @PathVariable UUID id,
            @Valid @RequestBody DecideMoneyDonationRequest request
    ) {
        return ResponseEntity.ok(extendedService.decideMoneyDonation(
                id, SecurityUtils.getCurrentUserId(), MoneyConfirmationStatus.DISPUTED, request));
    }
}
