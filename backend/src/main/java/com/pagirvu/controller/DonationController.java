package com.pagirvu.controller;

import com.pagirvu.dto.request.CreateDonationRequestDto;
import com.pagirvu.dto.request.CreateFoodDonationRequest;
import com.pagirvu.dto.request.CreateGoodsDonationRequest;
import com.pagirvu.dto.request.UpdateFoodDonationRequest;
import com.pagirvu.dto.request.UpdateGoodsDonationRequest;
import com.pagirvu.dto.response.DonationRequestResponse;
import com.pagirvu.dto.response.DonationResponse;
import com.pagirvu.dto.response.PagedResponse;
import com.pagirvu.enums.DonationStatus;
import com.pagirvu.enums.DonationType;
import com.pagirvu.security.SecurityUtils;
import com.pagirvu.service.DonationQueryService;
import com.pagirvu.service.DonationRequestService;
import com.pagirvu.service.FoodDonationService;
import com.pagirvu.service.GoodsDonationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/donations")
@Tag(name = "Donations", description = "Food and Goods donation creation, district browsing, and NGO request submission")
public class DonationController {

    private final FoodDonationService foodDonationService;
    private final GoodsDonationService goodsDonationService;
    private final DonationQueryService donationQueryService;
    private final DonationRequestService requestService;

    public DonationController(
            FoodDonationService foodDonationService,
            GoodsDonationService goodsDonationService,
            DonationQueryService donationQueryService,
            DonationRequestService requestService
    ) {
        this.foodDonationService = foodDonationService;
        this.goodsDonationService = goodsDonationService;
        this.donationQueryService = donationQueryService;
        this.requestService = requestService;
    }

    @PostMapping("/food")
    @PreAuthorize("hasRole('PROVIDER')")
    @Operation(summary = "Publish a new Food donation (servings-based, validated serving method and best-before time)")
    public ResponseEntity<DonationResponse> createFoodDonation(@Valid @RequestBody CreateFoodDonationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                foodDonationService.createFoodDonation(SecurityUtils.getCurrentUserId(), request)
        );
    }

    @PutMapping("/food/{id}")
    @PreAuthorize("hasRole('PROVIDER')")
    @Operation(summary = "Update an active Food donation owned by the authenticated provider")
    public ResponseEntity<DonationResponse> updateFoodDonation(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateFoodDonationRequest request
    ) {
        return ResponseEntity.ok(
                foodDonationService.updateFoodDonation(SecurityUtils.getCurrentUserId(), id, request)
        );
    }

    @PostMapping("/goods")
    @PreAuthorize("hasRole('PROVIDER')")
    @Operation(summary = "Publish a new Goods donation (district coordination only, no food rules or distance)")
    public ResponseEntity<DonationResponse> createGoodsDonation(@Valid @RequestBody CreateGoodsDonationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                goodsDonationService.createGoodsDonation(SecurityUtils.getCurrentUserId(), request)
        );
    }

    @PutMapping("/goods/{id}")
    @PreAuthorize("hasRole('PROVIDER')")
    @Operation(summary = "Update an active Goods donation owned by the authenticated provider")
    public ResponseEntity<DonationResponse> updateGoodsDonation(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateGoodsDonationRequest request
    ) {
        return ResponseEntity.ok(
                goodsDonationService.updateGoodsDonation(SecurityUtils.getCurrentUserId(), id, request)
        );
    }

    @PostMapping("/{id}/close")
    @PreAuthorize("hasRole('PROVIDER')")
    @Operation(summary = "Close a Food or Goods donation listing owned by the authenticated provider")
    public ResponseEntity<DonationResponse> closeDonation(@PathVariable UUID id) {
        return ResponseEntity.ok(goodsDonationService.closeDonation(SecurityUtils.getCurrentUserId(), id));
    }

    @GetMapping
    @Operation(summary = "Browse donations filtered by type, Tamil Nadu district, or status (prioritising same-district matches for NGOs)")
    public ResponseEntity<PagedResponse<DonationResponse>> browseDonations(
            @RequestParam(required = false) DonationType type,
            @RequestParam(required = false) UUID districtId,
            @RequestParam(required = false) String districtName,
            @RequestParam(required = false) DonationStatus status,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(
                donationQueryService.browseDonations(
                        type, districtId, districtName, status, SecurityUtils.getCurrentPrincipal(), pageable
                )
        );
    }

    @GetMapping("/{id}")
    @Operation(summary = "View donation details (includes approximate Haversine distance for FOOD donations when NGO coordinates are available)")
    public ResponseEntity<DonationResponse> getDonationById(@PathVariable UUID id) {
        return ResponseEntity.ok(
                donationQueryService.getDonationById(id, SecurityUtils.getCurrentPrincipal())
        );
    }

    @PostMapping("/{id}/requests")
    @PreAuthorize("hasRole('NGO')")
    @Operation(summary = "Submit an NGO request for an available Food or Goods donation")
    public ResponseEntity<DonationRequestResponse> createRequest(
            @PathVariable UUID id,
            @Valid @RequestBody CreateDonationRequestDto request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                requestService.createRequest(id, SecurityUtils.getCurrentUserId(), request)
        );
    }

    @GetMapping("/{id}/requests")
    @PreAuthorize("hasAnyRole('PROVIDER', 'ADMIN')")
    @Operation(summary = "List incoming NGO requests for a specific donation (restricted to owning provider or ADMIN)")
    public ResponseEntity<PagedResponse<DonationRequestResponse>> getDonationRequests(
            @PathVariable UUID id,
            @PageableDefault(size = 20, sort = "requestedAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(
                requestService.getRequestsForDonation(id, SecurityUtils.getCurrentPrincipal(), pageable)
        );
    }
}
