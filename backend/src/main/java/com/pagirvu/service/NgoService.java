package com.pagirvu.service;

import com.pagirvu.dto.request.NgoProfileUpdateRequest;
import com.pagirvu.dto.response.NgoProfileResponse;
import com.pagirvu.dto.response.VerificationDocumentResponse;
import com.pagirvu.entity.District;
import com.pagirvu.entity.NgoProfile;
import com.pagirvu.entity.VerificationDocument;
import com.pagirvu.enums.DocumentType;
import com.pagirvu.enums.VerificationStatus;
import com.pagirvu.exception.BadRequestException;
import com.pagirvu.exception.ResourceNotFoundException;
import com.pagirvu.mapper.ProfileMapper;
import com.pagirvu.repository.NgoProfileRepository;
import com.pagirvu.repository.VerificationDocumentRepository;
import com.pagirvu.storage.PrivateFileStorageService;
import com.pagirvu.util.CoordinateUtils;
import com.pagirvu.util.IstClock;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Objects;
import java.util.UUID;

@Service
public class NgoService {

    private final NgoProfileRepository ngoProfileRepository;
    private final VerificationDocumentRepository verificationDocumentRepository;
    private final PrivateFileStorageService storageService;
    private final DistrictService districtService;
    private final AuditLogService auditLogService;
    private final ProfileMapper profileMapper;

    public NgoService(
            NgoProfileRepository ngoProfileRepository,
            VerificationDocumentRepository verificationDocumentRepository,
            PrivateFileStorageService storageService,
            DistrictService districtService,
            AuditLogService auditLogService,
            ProfileMapper profileMapper
    ) {
        this.ngoProfileRepository = ngoProfileRepository;
        this.verificationDocumentRepository = verificationDocumentRepository;
        this.storageService = storageService;
        this.districtService = districtService;
        this.auditLogService = auditLogService;
        this.profileMapper = profileMapper;
    }

    @Transactional(readOnly = true)
    public NgoProfile getNgoEntityByUserId(UUID userId) {
        return ngoProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("NGO profile not found for current user."));
    }

    @Transactional(readOnly = true)
    public NgoProfile getNgoEntityById(UUID ngoId) {
        return ngoProfileRepository.findById(ngoId)
                .orElseThrow(() -> new ResourceNotFoundException("NGO profile not found with id: " + ngoId));
    }

    @Transactional(readOnly = true)
    public NgoProfileResponse getMyProfile(UUID currentUserId) {
        return profileMapper.toNgoResponse(getNgoEntityByUserId(currentUserId));
    }

    @Transactional
    public NgoProfileResponse updateMyProfile(UUID currentUserId, NgoProfileUpdateRequest request) {
        NgoProfile ngo = getNgoEntityByUserId(currentUserId);
        if (request.districtId() != null || StringUtils.hasText(request.districtName())) {
            District requestedDistrict = districtService.resolveDistrict(request.districtId(), request.districtName());
            if (ngo.getDistrict() != null && !requestedDistrict.getId().equals(ngo.getDistrict().getId())) {
                throw new BadRequestException("Registered Tamil Nadu District cannot be changed after registration.");
            }
        }

        String nextTrustName = request.trustName().trim();
        String nextAddress = request.address().trim();
        String nextRegDetails = request.registrationDetails().trim();

        boolean sensitiveChanged =
                !Objects.equals(normalizeStr(ngo.getTrustName()), nextTrustName)
                        || !Objects.equals(normalizeStr(ngo.getAddress()), nextAddress)
                        || !Objects.equals(normalizeStr(ngo.getRegistrationDetails()), nextRegDetails);

        ngo.setTrustName(nextTrustName);
        ngo.setContactPerson(request.contactPerson().trim());
        ngo.setContactEmail(request.contactEmail().trim().toLowerCase());
        ngo.setContactPhone(request.contactPhone().trim());
        ngo.setAddress(nextAddress);
        Double[] resolvedCoords = CoordinateUtils.resolveUpdatedPair(
                ngo.getLatitude(),
                ngo.getLongitude(),
                request.latitude(),
                request.longitude(),
                request.clearCoordinates()
        );
        ngo.setLatitude(resolvedCoords[0]);
        ngo.setLongitude(resolvedCoords[1]);
        ngo.setRegistrationDetails(nextRegDetails);
        if (request.acceptsMoneyDonations() != null) {
            ngo.setAcceptsMoneyDonations(request.acceptsMoneyDonations());
        }

        boolean reverificationTriggered = false;
        if (sensitiveChanged
                && (ngo.getVerificationStatus() == VerificationStatus.VERIFIED
                || ngo.getVerificationStatus() == VerificationStatus.UNDER_REVIEW
                || (ngo.getVerificationStatus() == VerificationStatus.REJECTED
                        && !verificationDocumentRepository.findByNgoIdOrderByUploadedAtDesc(ngo.getId()).isEmpty()))) {
            ngo.setVerificationStatus(VerificationStatus.PENDING);
            ngo.setRejectionReason(null);
            ngo.setReviewedAt(null);
            ngo.setSubmittedForReviewAt(IstClock.now());
            reverificationTriggered = true;
        }

        NgoProfile saved = ngoProfileRepository.save(ngo);
        auditLogService.logAction(
                saved.getUser(),
                reverificationTriggered ? "NGO_REVERIFICATION_TRIGGERED" : "NGO_PROFILE_UPDATED",
                "NGO_PROFILE",
                saved.getId().toString(),
                reverificationTriggered
                        ? "Modified sensitive NGO details; reset verification status to PENDING for Admin review."
                        : "Updated NGO profile details."
        );

        return profileMapper.toNgoResponse(saved);
    }

    private static String normalizeStr(String value) {
        return value == null ? "" : value.trim();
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
        NgoProfile ngo = getNgoEntityByUserId(currentUserId);
        PrivateFileStorageService.StoredFileResult stored = storageService.storeVerificationDocument(ngo.getId(), file);

        VerificationDocument doc = new VerificationDocument();
        doc.setNgo(ngo);
        doc.setDocumentType(documentType);
        doc.setCustomDocumentLabel(StringUtils.hasText(customDocumentLabel) ? customDocumentLabel.trim() : null);
        doc.setFileReference(stored.fileReference());
        doc.setOriginalFilename(stored.originalFilename());
        doc.setContentType(stored.contentType());
        doc.setFileSizeBytes(stored.fileSizeBytes());
        doc.setVerificationStatus(VerificationStatus.PENDING);
        VerificationDocument savedDoc = verificationDocumentRepository.save(doc);

        if (ngo.getVerificationStatus() == VerificationStatus.VERIFIED
                || ngo.getVerificationStatus() == VerificationStatus.REJECTED
                || ngo.getVerificationStatus() == VerificationStatus.UNDER_REVIEW
                || ngo.getVerificationStatus() == VerificationStatus.PENDING) {
            ngo.setVerificationStatus(VerificationStatus.PENDING);
            ngo.setRejectionReason(null);
            ngo.setReviewedAt(null);
            ngo.setSubmittedForReviewAt(IstClock.now());
            ngoProfileRepository.save(ngo);
        }

        auditLogService.logAction(ngo.getUser(), "NGO_DOCUMENT_UPLOADED", "VERIFICATION_DOCUMENT",
                savedDoc.getId().toString(), "Uploaded NGO verification document (status remains PENDING).");

        return profileMapper.toDocumentResponse(savedDoc);
    }

    @Transactional(readOnly = true)
    public List<VerificationDocumentResponse> getMyDocuments(UUID currentUserId) {
        NgoProfile ngo = getNgoEntityByUserId(currentUserId);
        return verificationDocumentRepository.findByNgoIdOrderByUploadedAtDesc(ngo.getId())
                .stream()
                .map(profileMapper::toDocumentResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<NgoProfileResponse> listVerifiedNgos() {
        return ngoProfileRepository.findByVerificationStatusOrderByTrustNameAsc(VerificationStatus.VERIFIED)
                .stream()
                .map(profileMapper::toNgoResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public Page<NgoProfileResponse> listNgosForAdmin(VerificationStatus status, Pageable pageable) {
        Page<NgoProfile> page = status != null
                ? ngoProfileRepository.findByVerificationStatus(status, pageable)
                : ngoProfileRepository.findAll(pageable);
        return page.map(profileMapper::toNgoResponse);
    }
}
