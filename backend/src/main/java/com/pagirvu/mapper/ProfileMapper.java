package com.pagirvu.mapper;

import com.pagirvu.dto.response.*;
import com.pagirvu.entity.*;
import com.pagirvu.util.AesEncryptionUtil;
import com.pagirvu.util.MaskingUtil;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class ProfileMapper {

    private final DistrictMapper districtMapper;
    private final AesEncryptionUtil aesEncryptionUtil;

    public ProfileMapper(DistrictMapper districtMapper, AesEncryptionUtil aesEncryptionUtil) {
        this.districtMapper = districtMapper;
        this.aesEncryptionUtil = aesEncryptionUtil;
    }

    public EventOrganiserDetailsResponse toEventDetailsResponse(EventProviderDetails details) {
        if (details == null) {
            return null;
        }
        return new EventOrganiserDetailsResponse(
                details.getId(),
                details.getOrganizerName(),
                details.getEmail(),
                details.getPhoneNumber(),
                details.getEventName(),
                details.getEventDate(),
                details.getEventLocation(),
                districtMapper.toResponse(details.getDistrict())
        );
    }

    public ProviderProfileResponse toProviderResponse(ProviderProfile profile, EventProviderDetails eventDetails) {
        return new ProviderProfileResponse(
                profile.getId(),
                profile.getUser().getId(),
                profile.getProviderName(),
                profile.getProviderClassification(),
                profile.isIndividualOrganizer(),
                profile.isOffersFood(),
                profile.isOffersGoods(),
                profile.getRegistrationNumber(),
                profile.getContactEmail(),
                profile.getContactPhone(),
                districtMapper.toResponse(profile.getDistrict()),
                profile.getAddress(),
                profile.getLatitude(),
                profile.getLongitude(),
                profile.getDescription(),
                profile.getVerificationStatus(),
                profile.getRejectionReason(),
                profile.getSubmittedForReviewAt(),
                profile.getReviewedAt(),
                toEventDetailsResponse(eventDetails),
                profile.getCreatedAt(),
                profile.getUpdatedAt()
        );
    }

    public NgoProfileResponse toNgoResponse(NgoProfile profile) {
        return new NgoProfileResponse(
                profile.getId(),
                profile.getUser().getId(),
                profile.getTrustName(),
                profile.getContactPerson(),
                profile.getContactEmail(),
                profile.getContactPhone(),
                districtMapper.toResponse(profile.getDistrict()),
                profile.getAddress(),
                profile.getLatitude(),
                profile.getLongitude(),
                profile.getRegistrationDetails(),
                profile.isAcceptsMoneyDonations(),
                profile.getVerificationStatus(),
                profile.getRejectionReason(),
                profile.getSubmittedForReviewAt(),
                profile.getReviewedAt(),
                profile.getCreatedAt(),
                profile.getUpdatedAt()
        );
    }

    public NgoPaymentDetailsResponse toPaymentResponse(NgoPaymentDetails details, boolean includeUnmaskedAccount) {
        NgoProfile ngo = details.getNgo();
        String decryptedAccount = aesEncryptionUtil.decrypt(details.getAccountNumberEncrypted());
        String masked = MaskingUtil.maskAccountNumber(decryptedAccount);
        boolean hasQr = details.getQrImageReference() != null && !details.getQrImageReference().isBlank();
        String qrUrl = hasQr ? "/api/v1/ngos/" + ngo.getId() + "/payment-qr" : null;

        return new NgoPaymentDetailsResponse(
                details.getId(),
                ngo.getId(),
                ngo.getTrustName(),
                ngo.getContactPerson(),
                ngo.getContactEmail(),
                ngo.getContactPhone(),
                details.getBankName(),
                details.getBranchName(),
                details.getAccountHolderName(),
                masked,
                includeUnmaskedAccount ? decryptedAccount : null,
                details.getIfscCode(),
                details.getUpiId(),
                hasQr,
                details.getQrOriginalFilename(),
                qrUrl,
                details.getPaymentInstructions(),
                details.getUpdatedAt()
        );
    }

    public VerificationDocumentResponse toDocumentResponse(VerificationDocument doc) {
        return new VerificationDocumentResponse(
                doc.getId(),
                doc.getProvider() != null ? doc.getProvider().getId() : null,
                doc.getNgo() != null ? doc.getNgo().getId() : null,
                doc.getDocumentType(),
                doc.getCustomDocumentLabel(),
                doc.getOriginalFilename(),
                doc.getContentType(),
                doc.getFileSizeBytes(),
                doc.getVerificationStatus(),
                doc.getRejectionReason(),
                doc.getReviewedBy() != null ? doc.getReviewedBy().getId() : null,
                doc.getUploadedAt(),
                doc.getReviewedAt()
        );
    }

    public AdminVerificationItemResponse toAdminVerificationItem(
            ProviderProfile provider,
            EventProviderDetails eventDetails,
            List<VerificationDocument> documents
    ) {
        return new AdminVerificationItemResponse(
                provider.getId(),
                provider.getProviderName(),
                provider.getProviderClassification(),
                provider.isIndividualOrganizer(),
                districtMapper.toResponse(provider.getDistrict()),
                provider.getVerificationStatus(),
                provider.getSubmittedForReviewAt(),
                provider.getRejectionReason(),
                provider.getReviewedBy() != null ? provider.getReviewedBy().getEmail() : null,
                provider.getReviewedAt(),
                toEventDetailsResponse(eventDetails),
                documents.stream().map(this::toDocumentResponse).toList()
        );
    }

    public AuditLogResponse toAuditLogResponse(AuditLog logEntry) {
        return new AuditLogResponse(
                logEntry.getId(),
                logEntry.getActorUser() != null ? logEntry.getActorUser().getId() : null,
                logEntry.getActorUser() != null ? logEntry.getActorUser().getEmail() : null,
                logEntry.getAction(),
                logEntry.getTargetEntity(),
                logEntry.getTargetId(),
                logEntry.getDescription(),
                logEntry.getCreatedAt()
        );
    }
}
