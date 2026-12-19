package com.pagirvu.controller;

import com.pagirvu.dto.request.ProviderProfileUpdateRequest;
import com.pagirvu.dto.response.DonationResponse;
import com.pagirvu.dto.response.PagedResponse;
import com.pagirvu.dto.response.ProviderProfileResponse;
import com.pagirvu.dto.response.VerificationDocumentResponse;
import com.pagirvu.enums.DocumentType;
import com.pagirvu.enums.DonationType;
import com.pagirvu.security.SecurityUtils;
import com.pagirvu.service.DonationQueryService;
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
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/providers")
@Tag(name = "Providers", description = "Provider profile management, donations listing, and private verification documents")
public class ProviderController {

    private final ProviderService providerService;
    private final DonationQueryService donationQueryService;

    public ProviderController(ProviderService providerService, DonationQueryService donationQueryService) {
        this.providerService = providerService;
        this.donationQueryService = donationQueryService;
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('PROVIDER')")
    @Operation(summary = "Get the authenticated provider's profile and event organiser details if Event-Based")
    public ResponseEntity<ProviderProfileResponse> getMyProfile() {
        return ResponseEntity.ok(providerService.getMyProfile(SecurityUtils.getCurrentUserId()));
    }

    @PutMapping("/me")
    @PreAuthorize("hasRole('PROVIDER')")
    @Operation(summary = "Update the authenticated provider's profile details")
    public ResponseEntity<ProviderProfileResponse> updateMyProfile(@Valid @RequestBody ProviderProfileUpdateRequest request) {
        return ResponseEntity.ok(providerService.updateMyProfile(SecurityUtils.getCurrentUserId(), request));
    }

    @GetMapping("/me/donations")
    @PreAuthorize("hasRole('PROVIDER')")
    @Operation(summary = "List food and goods donations created by the authenticated provider")
    public ResponseEntity<PagedResponse<DonationResponse>> getMyDonations(
            @RequestParam(required = false) DonationType type,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(donationQueryService.getMyDonations(SecurityUtils.getCurrentUserId(), type, pageable));
    }

    @PostMapping("/me/submit-for-review")
    @PreAuthorize("hasRole('PROVIDER')")
    @Operation(summary = "Explicitly submit provider profile & documents to Admin Pending Verification Queue")
    public ResponseEntity<ProviderProfileResponse> submitForReview() {
        return ResponseEntity.ok(providerService.submitForReview(SecurityUtils.getCurrentUserId()));
    }

    @PostMapping(value = "/me/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('PROVIDER')")
    @Operation(summary = "Upload private identity or organisation verification document (JPG, PNG, PDF)")
    public ResponseEntity<VerificationDocumentResponse> uploadDocument(
            @RequestParam("documentType") DocumentType documentType,
            @RequestParam(value = "customDocumentLabel", required = false) String customDocumentLabel,
            @RequestParam(value = "replaceDocumentId", required = false) UUID replaceDocumentId,
            @RequestParam(value = "submitForReview", required = false, defaultValue = "true") boolean submitForReview,
            @RequestPart("file") MultipartFile file
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                providerService.uploadDocument(
                        SecurityUtils.getCurrentUserId(),
                        documentType,
                        customDocumentLabel,
                        replaceDocumentId,
                        submitForReview,
                        file
                )
        );
    }

    @GetMapping("/me/documents")
    @PreAuthorize("hasRole('PROVIDER')")
    @Operation(summary = "List uploaded verification documents and their verification statuses for the current provider")
    public ResponseEntity<List<VerificationDocumentResponse>> getMyDocuments() {
        return ResponseEntity.ok(providerService.getMyDocuments(SecurityUtils.getCurrentUserId()));
    }

    @GetMapping("/documents/{documentId}/download")
    @Operation(summary = "Download a private verification document (restricted to owner and ADMIN)")
    public ResponseEntity<Resource> downloadDocument(@PathVariable UUID documentId) {
        ProviderService.DocumentDownload download =
                providerService.loadPrivateDocument(documentId, SecurityUtils.getCurrentPrincipal());

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(download.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(download.filename()).build().toString())
                .body(download.resource());
    }
}
