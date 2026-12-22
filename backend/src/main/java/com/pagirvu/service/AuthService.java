package com.pagirvu.service;

import com.pagirvu.dto.request.*;
import com.pagirvu.dto.response.AuthResponse;
import com.pagirvu.dto.response.UserSummaryResponse;
import com.pagirvu.entity.*;
import com.pagirvu.enums.AccountStatus;
import com.pagirvu.enums.ProviderClassification;
import com.pagirvu.enums.UserRole;
import com.pagirvu.enums.VerificationStatus;
import com.pagirvu.exception.BadRequestException;
import com.pagirvu.exception.ConflictException;
import com.pagirvu.exception.ResourceNotFoundException;
import com.pagirvu.exception.UnauthorizedException;
import com.pagirvu.mapper.UserMapper;
import com.pagirvu.repository.*;
import com.pagirvu.security.AuthenticatedUser;
import com.pagirvu.security.JwtTokenProvider;
import com.pagirvu.util.AesEncryptionUtil;
import com.pagirvu.util.CoordinateUtils;
import com.pagirvu.util.HashUtil;
import com.pagirvu.util.IstClock;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final ProviderProfileRepository providerProfileRepository;
    private final EventProviderDetailsRepository eventProviderDetailsRepository;
    private final NgoProfileRepository ngoProfileRepository;
    private final NgoPaymentDetailsRepository ngoPaymentDetailsRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final DistrictService districtService;
    private final AuditLogService auditLogService;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;
    private final AesEncryptionUtil aesEncryptionUtil;
    private final UserMapper userMapper;

    public AuthService(
            UserRepository userRepository,
            ProviderProfileRepository providerProfileRepository,
            EventProviderDetailsRepository eventProviderDetailsRepository,
            NgoProfileRepository ngoProfileRepository,
            NgoPaymentDetailsRepository ngoPaymentDetailsRepository,
            RefreshTokenRepository refreshTokenRepository,
            DistrictService districtService,
            AuditLogService auditLogService,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtTokenProvider jwtTokenProvider,
            AesEncryptionUtil aesEncryptionUtil,
            UserMapper userMapper
    ) {
        this.userRepository = userRepository;
        this.providerProfileRepository = providerProfileRepository;
        this.eventProviderDetailsRepository = eventProviderDetailsRepository;
        this.ngoProfileRepository = ngoProfileRepository;
        this.ngoPaymentDetailsRepository = ngoPaymentDetailsRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.districtService = districtService;
        this.auditLogService = auditLogService;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtTokenProvider = jwtTokenProvider;
        this.aesEncryptionUtil = aesEncryptionUtil;
        this.userMapper = userMapper;
    }

    @Transactional
    public AuthResponse registerProvider(ProviderRegistrationRequest request) {
        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmail(email)) {
            throw new ConflictException("An account with this email already exists.");
        }

        ProviderClassification classification = request.providerClassification();
        validateProviderRegistration(request, classification);
        CoordinateUtils.validatePair(request.latitude(), request.longitude());

        User user = createUser(request.fullName(), email, request.phoneNumber(), request.password(), UserRole.PROVIDER);

        ProviderProfile profile = new ProviderProfile();
        profile.setUser(user);
        profile.setProviderClassification(classification);
        profile.setVerificationStatus(VerificationStatus.PENDING);
        boolean shouldQueue = !Boolean.FALSE.equals(request.submitForReview());

        String notice;
        if (classification == ProviderClassification.EVENT_BASED) {
            EventOrganiserDetailsRequest eventReq = request.eventOrganiserDetails();
            if (eventReq.eventDate().isBefore(IstClock.today())) {
                throw new BadRequestException("Event date cannot be in the past.");
            }
            District eventDistrict = districtService.resolveDistrictReference(
                    eventReq.districtId() != null ? eventReq.districtId() : request.districtId(),
                    StringUtils.hasText(eventReq.districtName()) ? eventReq.districtName() : request.districtName()
            );

            profile.setIndividualOrganizer(true);
            profile.setProviderName(StringUtils.hasText(request.providerName())
                    ? request.providerName().trim()
                    : eventReq.organizerName().trim() + " - " + eventReq.eventName().trim());
            profile.setOffersFood(request.offersFood() == null || request.offersFood());
            profile.setOffersGoods(Boolean.TRUE.equals(request.offersGoods()));
            profile.setDistrict(eventDistrict);
            profile.setAddress(StringUtils.hasText(request.address()) ? request.address().trim() : eventReq.eventLocation().trim());
            profile.setContactEmail(eventReq.email().trim().toLowerCase());
            profile.setContactPhone(eventReq.phoneNumber().trim());
            profile.setLatitude(request.latitude());
            profile.setLongitude(request.longitude());
            profile.setDescription(request.description());
            if (shouldQueue) {
                profile.setSubmittedForReviewAt(IstClock.now());
            }

            ProviderProfile savedProfile = providerProfileRepository.save(profile);

            EventProviderDetails eventDetails = new EventProviderDetails();
            eventDetails.setProvider(savedProfile);
            eventDetails.setOrganizerName(eventReq.organizerName().trim());
            eventDetails.setEmail(eventReq.email().trim().toLowerCase());
            eventDetails.setPhoneNumber(eventReq.phoneNumber().trim());
            eventDetails.setEventName(eventReq.eventName().trim());
            eventDetails.setEventDate(eventReq.eventDate());
            eventDetails.setEventLocation(eventReq.eventLocation().trim());
            eventDetails.setDistrict(eventDistrict);
            eventProviderDetailsRepository.save(eventDetails);

            notice = "Registration submitted successfully. Your identity documents are pending verification.";
            auditLogService.logAction(user, "PROVIDER_REGISTERED", "PROVIDER_PROFILE",
                    savedProfile.getId().toString(),
                    "Registered Event-Based provider pending identity verification.");
        } else {
            District district = districtService.resolveDistrictReference(request.districtId(), request.districtName());
            if (request.eventOrganiserDetails() != null
                    && request.eventOrganiserDetails().eventDate().isBefore(IstClock.today())) {
                throw new BadRequestException("Event date cannot be in the past.");
            }
            profile.setIndividualOrganizer(false);
            profile.setProviderName(request.providerName().trim());
            profile.setDistrict(district);
            profile.setAddress(request.address().trim());
            profile.setLatitude(request.latitude());
            profile.setLongitude(request.longitude());
            profile.setDescription(request.description());
            profile.setRegistrationNumber(StringUtils.hasText(request.registrationNumber()) ? request.registrationNumber().trim() : null);
            profile.setContactEmail(StringUtils.hasText(request.contactEmail()) ? request.contactEmail().trim().toLowerCase() : email);
            profile.setContactPhone(StringUtils.hasText(request.contactPhone()) ? request.contactPhone().trim() : request.phoneNumber().trim());
            if (shouldQueue) {
                profile.setSubmittedForReviewAt(IstClock.now());
            }

            if (classification == ProviderClassification.GOODS_ONLY) {
                profile.setOffersFood(false);
                profile.setOffersGoods(true);
            } else {
                profile.setOffersFood(request.offersFood() == null || request.offersFood());
                profile.setOffersGoods(Boolean.TRUE.equals(request.offersGoods()));
            }

            ProviderProfile savedProfile = providerProfileRepository.save(profile);

            if (classification == ProviderClassification.BOTH && request.eventOrganiserDetails() != null) {
                EventOrganiserDetailsRequest eventReq = request.eventOrganiserDetails();
                District eventDistrict = districtService.resolveDistrictReference(
                        eventReq.districtId() != null ? eventReq.districtId() : district.getId(),
                        eventReq.districtName()
                );
                EventProviderDetails eventDetails = new EventProviderDetails();
                eventDetails.setProvider(savedProfile);
                eventDetails.setOrganizerName(eventReq.organizerName().trim());
                eventDetails.setEmail(eventReq.email().trim().toLowerCase());
                eventDetails.setPhoneNumber(eventReq.phoneNumber().trim());
                eventDetails.setEventName(eventReq.eventName().trim());
                eventDetails.setEventDate(eventReq.eventDate());
                eventDetails.setEventLocation(eventReq.eventLocation().trim());
                eventDetails.setDistrict(eventDistrict);
                eventProviderDetailsRepository.save(eventDetails);
            }

            notice = "Provider registration submitted and is pending verification.";
            auditLogService.logAction(user, "PROVIDER_REGISTERED", "PROVIDER_PROFILE",
                    savedProfile.getId().toString(),
                    "Registered " + classification.name() + " provider pending verification.");
        }

        return issueTokens(user, notice);
    }

    @Transactional
    public AuthResponse registerNgo(NgoRegistrationRequest request) {
        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmail(email)) {
            throw new ConflictException("An account with this email already exists.");
        }

        District district = districtService.resolveDistrictReference(request.districtId(), request.districtName());
        CoordinateUtils.validatePair(request.latitude(), request.longitude());
        User user = createUser(request.fullName(), email, request.phoneNumber(), request.password(), UserRole.NGO);

        NgoProfile ngo = new NgoProfile();
        ngo.setUser(user);
        ngo.setTrustName(request.trustName().trim());
        ngo.setContactPerson(request.contactPerson().trim());
        ngo.setContactEmail(request.contactEmail().trim().toLowerCase());
        ngo.setContactPhone(request.contactPhone().trim());
        ngo.setDistrict(district);
        ngo.setAddress(request.address().trim());
        ngo.setLatitude(request.latitude());
        ngo.setLongitude(request.longitude());
        ngo.setRegistrationDetails(request.registrationDetails().trim());
        boolean acceptsMoney = request.acceptsMoneyDonations() != null
                ? request.acceptsMoneyDonations()
                : request.paymentDetails() != null;
        if (acceptsMoney && request.paymentDetails() == null) {
            throw new BadRequestException("Please provide bank and UPI payment details when enabling direct money donations.");
        }
        ngo.setAcceptsMoneyDonations(acceptsMoney);
        ngo.setVerificationStatus(VerificationStatus.PENDING);
        if (!Boolean.FALSE.equals(request.submitForReview())) {
            ngo.setSubmittedForReviewAt(IstClock.now());
        }

        NgoProfile savedNgo = ngoProfileRepository.save(ngo);

        if (acceptsMoney && request.paymentDetails() != null) {
            NgoPaymentDetailsRequest payReq = request.paymentDetails();
            NgoPaymentDetails payment = new NgoPaymentDetails();
            payment.setNgo(savedNgo);
            payment.setBankName(payReq.bankName().trim());
            payment.setBranchName(payReq.branchName().trim());
            payment.setAccountHolderName(payReq.accountHolderName().trim());
            payment.setAccountNumberEncrypted(aesEncryptionUtil.encrypt(payReq.accountNumber().trim()));
            payment.setIfscCode(payReq.ifscCode().trim().toUpperCase());
            payment.setUpiId(payReq.upiId().trim());
            payment.setPaymentInstructions(payReq.paymentInstructions().trim());
            ngoPaymentDetailsRepository.save(payment);
        }

        auditLogService.logAction(user, "NGO_REGISTERED", "NGO_PROFILE",
                savedNgo.getId().toString(),
                "Registered NGO profile pending verification.");

        return issueTokens(user, "NGO registration submitted and is pending verification.");
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        String email = normalizeEmail(request.email());
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, request.password())
        );
        AuthenticatedUser principal = (AuthenticatedUser) authentication.getPrincipal();

        if (principal.getAccountStatus() != AccountStatus.ACTIVE) {
            throw new UnauthorizedException("Account is currently " + principal.getAccountStatus().name() + ".");
        }

        User userRef = userRepository.getReferenceById(principal.getId());
        return issueTokens(
                userRef,
                principal.getId(),
                principal.getEmail(),
                principal.getRole(),
                principal.toUserSummary(),
                null
        );
    }

    @Transactional
    public AuthResponse refresh(RefreshTokenRequest request) {
        String rawRefreshToken = request.refreshToken().trim();
        if (!jwtTokenProvider.validateRefreshToken(rawRefreshToken)) {
            throw new UnauthorizedException("Invalid or expired refresh token.");
        }

        String hash = HashUtil.sha256Hex(rawRefreshToken);
        RefreshToken stored = refreshTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new UnauthorizedException("Refresh token was not found or has been invalidated."));

        if (stored.isRevoked() || stored.getExpiresAt().isBefore(IstClock.now())) {
            throw new UnauthorizedException("Refresh token has been revoked or expired.");
        }

        User user = stored.getUser();
        if (user.getAccountStatus() != AccountStatus.ACTIVE) {
            throw new UnauthorizedException("Account is not active.");
        }

        stored.setRevoked(true);
        refreshTokenRepository.save(stored);

        return issueTokens(user, null);
    }

    @Transactional
    public void logout(LogoutRequest request) {
        String rawRefreshToken = request.refreshToken().trim();
        String hash = HashUtil.sha256Hex(rawRefreshToken);
        refreshTokenRepository.findByTokenHash(hash).ifPresent(token -> {
            token.setRevoked(true);
            refreshTokenRepository.save(token);
        });
    }

    @Transactional(readOnly = true)
    public UserSummaryResponse getCurrentUser(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found."));
        return userMapper.toSummary(user);
    }

    @Transactional
    public void changePassword(UUID userId, ChangePasswordRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found."));
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect.");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        refreshTokenRepository.revokeAllByUserId(user.getId());
        auditLogService.logAction(user, "USER_PASSWORD_CHANGED", "USER",
                user.getId().toString(), "User updated account password.");
    }

    private User createUser(String fullName, String email, String phone, String rawPassword, UserRole role) {
        User user = new User();
        user.setFullName(fullName.trim());
        user.setEmail(email);
        user.setPhoneNumber(phone.trim());
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setRole(role);
        user.setAccountStatus(AccountStatus.ACTIVE);
        return userRepository.save(user);
    }

    private AuthResponse issueTokens(User user, String notice) {
        return issueTokens(
                user,
                user.getId(),
                user.getEmail(),
                user.getRole(),
                userMapper.toSummary(user),
                notice
        );
    }

    private AuthResponse issueTokens(
            User userRef,
            UUID userId,
            String email,
            UserRole role,
            UserSummaryResponse userSummary,
            String notice
    ) {
        String accessToken = jwtTokenProvider.generateAccessToken(userId, email, role);
        String refreshTokenValue = jwtTokenProvider.generateRefreshToken(userId, email, role);

        RefreshToken tokenEntity = new RefreshToken();
        tokenEntity.setUser(userRef);
        tokenEntity.setTokenHash(HashUtil.sha256Hex(refreshTokenValue));
        tokenEntity.setExpiresAt(IstClock.now()
                .plusNanos(jwtTokenProvider.getRefreshExpirationMs() * 1_000_000L));
        tokenEntity.setRevoked(false);
        refreshTokenRepository.save(tokenEntity);

        return new AuthResponse(
                accessToken,
                refreshTokenValue,
                "Bearer",
                jwtTokenProvider.getAccessExpirationSeconds(),
                userSummary,
                notice
        );
    }

    private void validateProviderRegistration(ProviderRegistrationRequest req, ProviderClassification classification) {
        if (classification == ProviderClassification.EVENT_BASED) {
            if (req.eventOrganiserDetails() == null) {
                throw new BadRequestException("Event organiser details are required for Event-Based provider registration.");
            }
            return;
        }

        if (!StringUtils.hasText(req.providerName())) {
            throw new BadRequestException("Organisation / provider name is required for " + classification.name() + " registration.");
        }
        if (!StringUtils.hasText(req.address())) {
            throw new BadRequestException("Address is required for " + classification.name() + " registration.");
        }
        if (classification != ProviderClassification.GOODS_ONLY) {
            if (!StringUtils.hasText(req.registrationNumber())) {
                throw new BadRequestException("Organisation registration number is required for " + classification.name() + " registration.");
            }
            if (!StringUtils.hasText(req.contactEmail())) {
                throw new BadRequestException("Organisation contact email is required for " + classification.name() + " registration.");
            }
            if (!StringUtils.hasText(req.contactPhone())) {
                throw new BadRequestException("Organisation contact phone is required for " + classification.name() + " registration.");
            }
        }
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase();
    }
}
