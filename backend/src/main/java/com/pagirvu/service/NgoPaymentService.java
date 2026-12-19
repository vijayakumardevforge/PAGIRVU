package com.pagirvu.service;

import com.pagirvu.dto.request.NgoPaymentDetailsRequest;
import com.pagirvu.dto.response.NgoPaymentDetailsResponse;
import com.pagirvu.entity.NgoPaymentDetails;
import com.pagirvu.entity.NgoProfile;
import com.pagirvu.entity.ProviderProfile;
import com.pagirvu.enums.AccountStatus;
import com.pagirvu.enums.UserRole;
import com.pagirvu.enums.VerificationStatus;
import com.pagirvu.exception.ForbiddenActionException;
import com.pagirvu.exception.ResourceNotFoundException;
import com.pagirvu.mapper.ProfileMapper;
import com.pagirvu.repository.NgoPaymentDetailsRepository;
import com.pagirvu.repository.ProviderProfileRepository;
import com.pagirvu.security.AuthenticatedUser;
import com.pagirvu.storage.PrivateFileStorageService;
import com.pagirvu.util.AesEncryptionUtil;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

@Service
public class NgoPaymentService {

    private final NgoPaymentDetailsRepository paymentDetailsRepository;
    private final ProviderProfileRepository providerProfileRepository;
    private final NgoService ngoService;
    private final AuditLogService auditLogService;
    private final PrivateFileStorageService storageService;
    private final AesEncryptionUtil aesEncryptionUtil;
    private final ProfileMapper profileMapper;

    public NgoPaymentService(
            NgoPaymentDetailsRepository paymentDetailsRepository,
            ProviderProfileRepository providerProfileRepository,
            NgoService ngoService,
            AuditLogService auditLogService,
            PrivateFileStorageService storageService,
            AesEncryptionUtil aesEncryptionUtil,
            ProfileMapper profileMapper
    ) {
        this.paymentDetailsRepository = paymentDetailsRepository;
        this.providerProfileRepository = providerProfileRepository;
        this.ngoService = ngoService;
        this.auditLogService = auditLogService;
        this.storageService = storageService;
        this.aesEncryptionUtil = aesEncryptionUtil;
        this.profileMapper = profileMapper;
    }

    @Transactional(readOnly = true)
    public NgoPaymentDetailsResponse getMyPaymentDetails(UUID currentUserId) {
        NgoProfile ngo = ngoService.getNgoEntityByUserId(currentUserId);
        NgoPaymentDetails details = paymentDetailsRepository.findByNgoId(ngo.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Payment details have not been configured for your NGO yet."));
        return profileMapper.toPaymentResponse(details, true);
    }

    @Transactional
    public NgoPaymentDetailsResponse upsertMyPaymentDetails(UUID currentUserId, NgoPaymentDetailsRequest request) {
        NgoProfile ngo = ngoService.getNgoEntityByUserId(currentUserId);
        NgoPaymentDetails details = paymentDetailsRepository.findByNgoId(ngo.getId())
                .orElseGet(() -> {
                    NgoPaymentDetails created = new NgoPaymentDetails();
                    created.setNgo(ngo);
                    return created;
                });

        details.setBankName(request.bankName().trim());
        details.setBranchName(request.branchName().trim());
        details.setAccountHolderName(request.accountHolderName().trim());
        details.setAccountNumberEncrypted(aesEncryptionUtil.encrypt(request.accountNumber().trim()));
        details.setIfscCode(request.ifscCode().trim().toUpperCase());
        details.setUpiId(request.upiId().trim());
        details.setPaymentInstructions(request.paymentInstructions().trim());
        ngo.setAcceptsMoneyDonations(true);

        NgoPaymentDetails saved = paymentDetailsRepository.save(details);
        auditLogService.logAction(ngo.getUser(), "NGO_PAYMENT_DETAILS_UPDATED", "NGO_PAYMENT_DETAILS",
                saved.getId().toString(), "Updated NGO bank and UPI instructions.");

        return profileMapper.toPaymentResponse(saved, true);
    }

    @Transactional
    public NgoPaymentDetailsResponse uploadMyPaymentQr(UUID currentUserId, MultipartFile file) {
        NgoProfile ngo = ngoService.getNgoEntityByUserId(currentUserId);
        NgoPaymentDetails details = paymentDetailsRepository.findByNgoId(ngo.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Please save bank & UPI payment details before uploading a QR image."));

        String oldQrRef = details.getQrImageReference();
        PrivateFileStorageService.StoredFileResult stored = storageService.storePaymentQr(ngo.getId(), file);
        details.setQrImageReference(stored.fileReference());
        details.setQrOriginalFilename(stored.originalFilename());

        NgoPaymentDetails saved = paymentDetailsRepository.save(details);
        if (oldQrRef != null && !oldQrRef.isBlank() && !oldQrRef.equals(stored.fileReference())) {
            storageService.deleteStoredFile(oldQrRef);
        }
        auditLogService.logAction(ngo.getUser(), "NGO_PAYMENT_QR_UPDATED", "NGO_PAYMENT_DETAILS",
                saved.getId().toString(), "Uploaded NGO UPI QR code image.");

        return profileMapper.toPaymentResponse(saved, true);
    }

    @Transactional(readOnly = true)
    public NgoPaymentDetailsResponse getPaymentDetailsForAuthorizedViewer(UUID ngoId, AuthenticatedUser viewer) {
        verifyAuthorizedPaymentViewer(ngoId, viewer);
        NgoPaymentDetails details = paymentDetailsRepository.findByNgoId(ngoId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment details are not configured for NGO: " + ngoId));
        return profileMapper.toPaymentResponse(details, true);
    }

    @Transactional(readOnly = true)
    public QrDownload loadPaymentQr(UUID ngoId, AuthenticatedUser viewer) {
        verifyAuthorizedPaymentViewer(ngoId, viewer);
        NgoPaymentDetails details = paymentDetailsRepository.findByNgoId(ngoId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment details not found for NGO: " + ngoId));
        if (details.getQrImageReference() == null || details.getQrImageReference().isBlank()) {
            throw new ResourceNotFoundException("No UPI QR image uploaded for NGO: " + ngoId);
        }
        Resource resource = storageService.loadAsResource(details.getQrImageReference());
        String filename = details.getQrOriginalFilename() != null ? details.getQrOriginalFilename() : "upi-qr.png";
        String lower = filename.toLowerCase();
        String contentType = lower.endsWith(".jpg") || lower.endsWith(".jpeg") ? "image/jpeg"
                : (lower.endsWith(".webp") ? "image/webp" : "image/png");
        return new QrDownload(resource, filename, contentType);
    }

    private void verifyAuthorizedPaymentViewer(UUID ngoId, AuthenticatedUser viewer) {
        if (viewer.getRole() == UserRole.ADMIN) {
            return;
        }
        if (viewer.getRole() == UserRole.PROVIDER) {
            ProviderProfile provider = providerProfileRepository.findByUserId(viewer.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Provider profile not found."));
            if (provider.getVerificationStatus() != VerificationStatus.VERIFIED
                    || provider.getUser().getAccountStatus() != AccountStatus.ACTIVE) {
                throw new ForbiddenActionException(
                        "Your Provider / Donor account must be verified by an Admin and active before viewing NGO bank or UPI details.");
            }
            NgoProfile ngo = ngoService.getNgoEntityById(ngoId);
            if (ngo.getVerificationStatus() != VerificationStatus.VERIFIED
                    || ngo.getUser().getAccountStatus() != AccountStatus.ACTIVE) {
                throw new ForbiddenActionException("Payment details are only available for verified, active Trusts / NGOs.");
            }
            return;
        }
        if (viewer.getRole() == UserRole.NGO) {
            NgoProfile viewerNgo = ngoService.getNgoEntityByUserId(viewer.getId());
            if (viewerNgo.getId().equals(ngoId)) {
                return;
            }
        }
        throw new ForbiddenActionException("You are not authorised to view another NGO's sensitive payment instructions.");
    }

    public record QrDownload(Resource resource, String filename, String contentType) {
    }
}
