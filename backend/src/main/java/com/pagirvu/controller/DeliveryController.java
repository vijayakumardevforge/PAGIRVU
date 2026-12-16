package com.pagirvu.controller;

import com.pagirvu.dto.request.ConfirmReceiptRequest;
import com.pagirvu.dto.request.CreateDeliveryRequest;
import com.pagirvu.dto.request.HandoverBatchRequest;
import com.pagirvu.dto.request.UpdateDeliveryStatusRequest;
import com.pagirvu.dto.response.DeliveryResponse;
import com.pagirvu.dto.response.PagedResponse;
import com.pagirvu.security.SecurityUtils;
import com.pagirvu.service.DeliveryService;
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
@RequestMapping("/api/v1/deliveries")
@Tag(name = "Deliveries", description = "Pickup scheduling and delivery status tracking")
public class DeliveryController {

    private final DeliveryService deliveryService;

    public DeliveryController(DeliveryService deliveryService) {
        this.deliveryService = deliveryService;
    }

    @PostMapping
    @Operation(summary = "Create or update scheduled pickup details for an accepted donation request")
    public ResponseEntity<DeliveryResponse> scheduleDelivery(@Valid @RequestBody CreateDeliveryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                deliveryService.scheduleDelivery(request, SecurityUtils.getCurrentPrincipal())
        );
    }

    @GetMapping
    @Operation(summary = "List deliveries involving the current user (or all deliveries for ADMIN)")
    public ResponseEntity<PagedResponse<DeliveryResponse>> listDeliveries(
            @PageableDefault(size = 20, sort = "updatedAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(deliveryService.getMyDeliveries(SecurityUtils.getCurrentPrincipal(), pageable));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get delivery details by ID (participants or ADMIN)")
    public ResponseEntity<DeliveryResponse> getDeliveryById(@PathVariable UUID id) {
        return ResponseEntity.ok(deliveryService.getDeliveryById(id, SecurityUtils.getCurrentPrincipal()));
    }

    @PutMapping("/{id}/status")
    @Operation(summary = "Update delivery status (SCHEDULED -> PICKED_UP -> IN_TRANSIT -> DELIVERED -> COMPLETED)")
    public ResponseEntity<DeliveryResponse> updateDeliveryStatusPut(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateDeliveryStatusRequest request
    ) {
        return ResponseEntity.ok(
                deliveryService.updateDeliveryStatus(id, request, SecurityUtils.getCurrentPrincipal())
        );
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Update delivery status (PATCH alias)")
    public ResponseEntity<DeliveryResponse> updateDeliveryStatusPatch(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateDeliveryStatusRequest request
    ) {
        return ResponseEntity.ok(
                deliveryService.updateDeliveryStatus(id, request, SecurityUtils.getCurrentPrincipal())
        );
    }

    @PostMapping("/handover")
    @PreAuthorize("hasRole('PROVIDER')")
    @Operation(summary = "Provider dispatches a handover batch for an accepted donation request")
    public ResponseEntity<DeliveryResponse> createHandover(@Valid @RequestBody HandoverBatchRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                deliveryService.createHandoverBatch(request, SecurityUtils.getCurrentUserId())
        );
    }

    @PostMapping("/{id}/confirm-receipt")
    @PreAuthorize("hasRole('NGO')")
    @Operation(summary = "NGO confirms receipt quantity and condition for a handover batch")
    public ResponseEntity<DeliveryResponse> confirmReceipt(
            @PathVariable UUID id,
            @Valid @RequestBody ConfirmReceiptRequest request
    ) {
        return ResponseEntity.ok(
                deliveryService.confirmReceipt(id, request, SecurityUtils.getCurrentUserId())
        );
    }
}
