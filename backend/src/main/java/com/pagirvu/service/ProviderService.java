package com.pagirvu.service;

import com.pagirvu.dto.request.EventOrganiserDetailsRequest;
import com.pagirvu.dto.request.ProviderProfileUpdateRequest;
import com.pagirvu.dto.response.ProviderProfileResponse;
import com.pagirvu.dto.response.VerificationDocumentResponse;
import com.pagirvu.entity.*;
import com.pagirvu.enums.DocumentType;
import com.pagirvu.enums.UserRole;
import com.pagirvu.enums.VerificationStatus;
import com.pagirvu.exception.BadRequestException;
import com.pagirvu.exception.ForbiddenActionException;
import com.pagirvu.exception.ResourceNotFoundException;
import com.pagirvu.mapper.ProfileMapper;
import com.pagirvu.repository.*;
import com.pagirvu.security.AuthenticatedUser;
import com.pagirvu.storage.PrivateFileStorageService;
import com.pagirvu.util.CoordinateUtils;
import com.pagirvu.util.IstClock;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@Service
public class ProviderService {

    private final ProviderProfileRepository providerProfileRepository;
    private final EventProviderDetailsRepository eventProviderDetailsRepository;
    private final VerificationDocumentRepository verificationDocumentRepository;
    private final DistrictService districtService;
    private final AuditLogService auditLogService;
    private final PrivateFileStorageService storageService;
    private final ProfileMapper profileMapper;

    public ProviderService(
            ProviderProfileRepository providerProfileRepository,
            EventProviderDetailsRepository eventProviderDetailsRepository,
            VerificationDocumentRepository verificationDocumentRepository,
            DistrictService districtService,
            AuditLogService auditLogService,
            PrivateFileStorageService storageService,
            ProfileMapper profileMapper
    ) {
        this.providerProfileRepository = providerProfileRepository;
        this.eventProviderDetailsRepository = eventProviderDetailsRepository;
        this.verificationDocumentRepository = verificationDocumentRepository;
        this.districtService = districtService;
        this.auditLogService = auditLogService;
        this.storageService = storageService;
        this.profileMapper = profileMapper;
    }

    @Transactional(readOnly = true)
    public ProviderProfile getProviderEntityByUserId(UUID userId) {
        return providerProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Provider profile not found for current user."));
    }

    @Transactional(readOnly = true)
    public ProviderProfileResponse getMyProfile(UUID currentUserId) {
        ProviderProfile profile = getProviderEntityByUserId(currentUserId);
        EventProviderDetails eventDetails = eventProviderDetailsRepository.findByProviderId(profile.getId()).orElse(null);
        return profileMapper.toProviderResponse(profile, eventDetails);
    }

    @Transactional
    public ProviderProfileResponse updateMyProfile(UUID currentUserId, ProviderProfileUpdateRequest request) {
        ProviderProfile profile = getProviderEntityByUserId(currentUserId);

        if (StringUtils.hasText(request.providerName())) {
            profile.setProviderName(request.providerName().trim());
        }
        if (request.offersFood() != null) {
            profile.setOffersFood(request.offersFood());
        }
        if (request.offersGoods() != null) {
            profile.setOffersGoods(request.offersGoods());
        }
        if (request.registrationNumber() != null) {
            profile.setRegistrationNumber(StringUtils.hasText(request.registrationNumber()) ? request.registrationNumber().trim() : null);
        }
        if (request.contactEmail() != null) {
            profile.setContactEmail(StringUtils.hasText(request.contactEmail()) ? request.contactEmail().trim().toLowerCase() : null);
        }
        if (request.contactPhone() != null) {
            profile.setContactPhone(StringUtils.hasText(request.contactPhone()) ? request.contactPhone().trim() : null);
        }
        if (request.districtId() != null || StringUtils.hasText(request.districtName())) {
            District requestedDistrict = districtService.resolveDistrict(request.districtId(), request.districtName());
            if (profile.getDistrict() != null && !requestedDistrict.getId().equals(profile.getDistrict().getId())) {
                throw new BadRequestException("Registered Tamil Nadu District cannot be changed after registration.");
            }
        }
        if (request.address() != null) {
            profile.setAddress(request.address().trim());
        }
        Double[] resolvedCoords = CoordinateUtils.resolveUpdatedPair(
                profile.getLatitude(),
                profile.getLongitude(),
                request.latitude(),
                request.longitude(),
                request.clearCoordinates()
        );
        profile.setLatitude(resolvedCoords[0]);
        profile.setLongitude(resolvedCoords[1]);
        if (request.description() != null) {
            profile.setDescription(request.description());
        }

        ProviderProfile saved = providerProfileRepository.save(profile);
        EventProviderDetails eventDetails = eventProviderDetailsRepository.findByProviderId(saved.getId()).orElse(null);

        if (request.eventOrganiserDetails() != null) {
            EventOrganiserDetailsRequest evReq = request.eventOrganiserDetails();
            if (eventDetails == null) {
                eventDetails = new EventProviderDetails();
                eventDetails.setProvider(saved);
            }
            eventDetails.setOrganizerName(evReq.organizerName().trim());
            eventDetails.setEmail(evReq.email().trim().toLowerCase());
            eventDetails.setPhoneNumber(evReq.phoneNumber().trim());
            eventDetails.setEventName(evReq.eventName().trim());
            eventDetails.setEventDate(evReq.eventDate());
            eventDetails.setEventLocation(evReq.eventLocation().trim());
            District evDistrict = districtService.resolveDistrict(
                    evReq.districtId() != null ? evReq.districtId() : saved.getDistrict().getId(),
                    evReq.districtName()
            );
            eventDetails.setDistrict(evDistrict);
            eventDetails = eventProviderDetailsRepository.save(eventDetails);
        }

        auditLogService.logAction(saved.getUser(), "PROVIDER_PROFILE_UPDATED", "PROVIDER_PROFILE",
                saved.getId().toString(), "Updated provider profile details.");

        return profileMapper.toProviderResponse(saved, eventDetails);
    }

    @Transactional
    public VerificationDocumentResponse uploadDocument(
            UUID currentUserId,
            DocumentType documentType,
            String customDocumentLabel,
            MultipartFile file
    ) {
        if (documentType == null) {
            throw new BadRequestException("Document type is required.");
        }
        if (documentType == DocumentType.OTHER && !StringUtils.hasText(customDocumentLabel)) {
            throw new BadRequestException("Custom document label is required when document type is OTHER.");
        }

        ProviderProfile provider = getProviderEntityByUserId(currentUserId);
        PrivateFileStorageService.StoredFileResult stored = storageService.storeVerificationDocument(provider.getId(), file);

        VerificationDocument doc = new VerificationDocument();
        doc.setProvider(provider);
        doc.setDocumentType(documentType);
        doc.setCustomDocumentLabel(StringUtils.hasText(customDocumentLabel) ? customDocumentLabel.trim() : null);
        doc.setFileReference(stored.fileReference());
        doc.setOriginalFilename(stored.originalFilename());
        doc.setContentType(stored.contentType());
        doc.setFileSizeBytes(stored.fileSizeBytes());
        doc.setVerificationStatus(VerificationStatus.PENDING);
        VerificationDocument savedDoc = verificationDocumentRepository.save(doc);

        if (provider.getVerificationStatus() == VerificationStatus.REJECTED
                || provider.getVerificationStatus() == VerificationStatus.PENDING) {
            provider.setVerificationStatus(VerificationStatus.PENDING);
            provider.setSubmittedForReviewAt(IstClock.now());
            providerProfileRepository.save(provider);
        }

        auditLogService.logAction(provider.getUser(), "VERIFICATION_DOCUMENT_UPLOADED", "VERIFICATION_DOCUMENT",
                savedDoc.getId().toString(),
                "Uploaded private verification document of type " + documentType.name() + " (status remains PENDING).");

        return profileMapper.toDocumentResponse(savedDoc);
    }

    @Transactional(readOnly = true)
    public List<VerificationDocumentResponse> getMyDocuments(UUID currentUserId) {
        ProviderProfile provider = getProviderEntityByUserId(currentUserId);
        return verificationDocumentRepository.findByProviderIdOrderByUploadedAtDesc(provider.getId())
                .stream()
                .map(profileMapper::toDocumentResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public DocumentDownload loadPrivateDocument(UUID documentId, AuthenticatedUser viewer) {
        VerificationDocument doc = verificationDocumentRepository.findById(documentId)
                .orElseThrow(() -> new ResourceNotFoundException("Verification document not found."));

        boolean isAdmin = viewer.getRole() == UserRole.ADMIN;
        boolean isOwningProvider = doc.getProvider() != null
                && doc.getProvider().getUser().getId().equals(viewer.getId());
        boolean isOwningNgo = doc.getNgo() != null
                && doc.getNgo().getUser().getId().equals(viewer.getId());

        if (!isAdmin && !isOwningProvider && !isOwningNgo) {
            throw new ForbiddenActionException("You are not authorised to view or download this private identity document.");
        }

        Resource resource = storageService.loadAsResource(doc.getFileReference());
        return new DocumentDownload(resource, doc.getOriginalFilename(), doc.getContentType());
    }

    public record DocumentDownload(Resource resource, String filename, String contentType) {
    }
}
