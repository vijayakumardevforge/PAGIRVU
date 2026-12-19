package com.pagirvu.controller;

import com.pagirvu.dto.request.NgoPaymentDetailsRequest;
import com.pagirvu.dto.request.NgoProfileUpdateRequest;
import com.pagirvu.dto.response.*;
import com.pagirvu.enums.DocumentType;
import com.pagirvu.security.SecurityUtils;
import com.pagirvu.service.DonationRequestService;
import com.pagirvu.service.NgoPaymentService;
import com.pagirvu.service.NgoService;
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
@RequestMapping("/api/v1/ngos")
@Tag(name = "NGOs", description = "NGO / Trust profile management, donation requests, bank/UPI details, and QR upload")
public class NgoController {

    private final NgoService ngoService;
    private final NgoPaymentService ngoPaymentService;
    private final DonationRequestService requestService;

    public NgoController(
            NgoService ngoService,
            NgoPaymentService ngoPaymentService,
            DonationRequestService requestService
    ) {
        this.ngoService = ngoService;
        this.ngoPaymentService = ngoPaymentService;
        this.requestService = requestService;
    }

    @GetMapping
    @Operation(summary = "List verified NGOs / Trusts available for directed donations")
    public ResponseEntity<List<NgoProfileResponse>> listVerifiedNgos() {
        return ResponseEntity.ok(ngoService.listVerifiedNgos(SecurityUtils.getCurrentPrincipal()));
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('NGO')")
    @Operation(summary = "Get the authenticated NGO's profile")
    public ResponseEntity<NgoProfileResponse> getMyProfile() {
        return ResponseEntity.ok(ngoService.getMyProfile(SecurityUtils.getCurrentUserId()));
    }

    @PutMapping("/me")
    @PreAuthorize("hasRole('NGO')")
    @Operation(summary = "Update the authenticated NGO's profile")
    public ResponseEntity<NgoProfileResponse> updateMyProfile(@Valid @RequestBody NgoProfileUpdateRequest request) {
        return ResponseEntity.ok(ngoService.updateMyProfile(SecurityUtils.getCurrentUserId(), request));
    }

    @GetMapping("/me/payment-details")
    @PreAuthorize("hasRole('NGO')")
    @Operation(summary = "Retrieve the authenticated NGO's own bank, UPI, QR, and payment instructions")
    public ResponseEntity<NgoPaymentDetailsResponse> getMyPaymentDetails() {
        return ResponseEntity.ok(ngoPaymentService.getMyPaymentDetails(SecurityUtils.getCurrentUserId()));
    }

    @PutMapping("/me/payment-details")
    @PreAuthorize("hasRole('NGO')")
    @Operation(summary = "Create or update the authenticated NGO's bank, UPI, and external payment instructions")
    public ResponseEntity<NgoPaymentDetailsResponse> upsertMyPaymentDetails(
            @Valid @RequestBody NgoPaymentDetailsRequest request
    ) {
        return ResponseEntity.ok(ngoPaymentService.upsertMyPaymentDetails(SecurityUtils.getCurrentUserId(), request));
    }

    @PostMapping(value = "/me/payment-qr", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('NGO')")
    @Operation(summary = "Upload or replace the authenticated NGO's UPI QR code image")
    public ResponseEntity<NgoPaymentDetailsResponse> uploadPaymentQr(@RequestPart("file") MultipartFile file) {
        return ResponseEntity.ok(ngoPaymentService.uploadMyPaymentQr(SecurityUtils.getCurrentUserId(), file));
    }

    @GetMapping("/me/requests")
    @PreAuthorize("hasRole('NGO')")
    @Operation(summary = "List donation requests submitted by the authenticated NGO")
    public ResponseEntity<PagedResponse<DonationRequestResponse>> getMyRequests(
            @PageableDefault(size = 20, sort = "requestedAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(requestService.getMyNgoRequests(SecurityUtils.getCurrentUserId(), pageable));
    }

    @PostMapping("/me/submit-for-review")
    @PreAuthorize("hasRole('NGO')")
    @Operation(summary = "Explicitly submit NGO profile & documents to Admin Pending Verification Queue")
    public ResponseEntity<NgoProfileResponse> submitForReview() {
        return ResponseEntity.ok(ngoService.submitForReview(SecurityUtils.getCurrentUserId()));
    }

    @PostMapping(value = "/me/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('NGO')")
    @Operation(summary = "Upload private NGO/Trust verification document (JPG, PNG, PDF)")
    public ResponseEntity<VerificationDocumentResponse> uploadNgoDocument(
            @RequestParam("documentType") DocumentType documentType,
            @RequestParam(value = "customDocumentLabel", required = false) String customDocumentLabel,
            @RequestParam(value = "replaceDocumentId", required = false) UUID replaceDocumentId,
            @RequestParam(value = "submitForReview", required = false, defaultValue = "true") boolean submitForReview,
            @RequestPart("file") MultipartFile file
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                ngoService.uploadDocument(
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
    @PreAuthorize("hasRole('NGO')")
    @Operation(summary = "List uploaded verification documents for the authenticated NGO")
    public ResponseEntity<List<VerificationDocumentResponse>> getMyNgoDocuments() {
        return ResponseEntity.ok(ngoService.getMyDocuments(SecurityUtils.getCurrentUserId()));
    }

    @GetMapping("/{ngoId}/payment-details")
    @PreAuthorize("hasAnyRole('PROVIDER', 'NGO', 'ADMIN')")
    @Operation(summary = "Get a selected NGO's official bank & UPI donation details (restricted to authenticated Providers, owning NGO, or ADMIN)")
    public ResponseEntity<NgoPaymentDetailsResponse> getNgoPaymentDetails(@PathVariable UUID ngoId) {
        return ResponseEntity.ok(
                ngoPaymentService.getPaymentDetailsForAuthorizedViewer(ngoId, SecurityUtils.getCurrentPrincipal())
        );
    }

    @GetMapping("/{ngoId}/payment-qr")
    @PreAuthorize("hasAnyRole('PROVIDER', 'NGO', 'ADMIN')")
    @Operation(summary = "Download/view the selected NGO's official UPI QR image")
    public ResponseEntity<Resource> downloadPaymentQr(@PathVariable UUID ngoId) {
        NgoPaymentService.QrDownload download =
                ngoPaymentService.loadPaymentQr(ngoId, SecurityUtils.getCurrentPrincipal());

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(download.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(download.filename()).build().toString())
                .body(download.resource());
    }
}
