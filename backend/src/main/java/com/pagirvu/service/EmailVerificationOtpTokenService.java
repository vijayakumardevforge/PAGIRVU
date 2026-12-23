package com.pagirvu.service;

import com.pagirvu.dto.request.VerifyEmailOtpRequest;
import com.pagirvu.dto.response.VerifyEmailOtpResponse;
import com.pagirvu.entity.EmailVerificationOtp;
import com.pagirvu.exception.BadRequestException;
import com.pagirvu.exception.ConflictException;
import com.pagirvu.exception.TooManyRequestsException;
import com.pagirvu.repository.EmailVerificationOtpRepository;
import com.pagirvu.repository.UserRepository;
import com.pagirvu.util.HashUtil;
import com.pagirvu.util.IstClock;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.Locale;

@Service
public class EmailVerificationOtpTokenService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final int MAX_ATTEMPTS = 5;

    private final UserRepository userRepository;
    private final EmailVerificationOtpRepository otpRepository;
    private final long otpExpirationMinutes;
    private final long otpCooldownSeconds;
    private final long otpDailyLimit;
    private final long proofExpirationMinutes;

    public EmailVerificationOtpTokenService(
            UserRepository userRepository,
            EmailVerificationOtpRepository otpRepository,
            @Value("${app.mail.otp-expiration-minutes:10}") long otpExpirationMinutes,
            @Value("${app.mail.otp-cooldown-seconds:30}") long otpCooldownSeconds,
            @Value("${app.mail.otp-daily-limit:5}") long otpDailyLimit,
            @Value("${app.mail.otp-proof-expiration-minutes:60}") long proofExpirationMinutes
    ) {
        this.userRepository = userRepository;
        this.otpRepository = otpRepository;
        this.otpExpirationMinutes = Math.max(3L, otpExpirationMinutes);
        this.otpCooldownSeconds = Math.max(0L, otpCooldownSeconds);
        this.otpDailyLimit = Math.max(1L, otpDailyLimit);
        this.proofExpirationMinutes = Math.max(15L, proofExpirationMinutes);
    }

    @Transactional
    public PendingOtpEmail createOtp(String rawEmail) {
        String email = normalizeEmail(rawEmail);
        if (userRepository.existsByEmail(email)) {
            throw new ConflictException("An account with this email already exists. Please sign in instead.");
        }

        OffsetDateTime now = IstClock.now();
        if (otpCooldownSeconds > 0) {
            otpRepository.findFirstByEmailOrderByCreatedAtDesc(email).ifPresent(latest -> {
                if (latest.getUsedAt() == null && latest.getCreatedAt().plusSeconds(otpCooldownSeconds).isAfter(now)) {
                    throw new TooManyRequestsException(
                            "Verification code already sent recently. Please wait " + otpCooldownSeconds + " seconds before requesting another."
                    );
                }
            });
        }

        LocalDate todayIst = IstClock.today();
        OffsetDateTime dayStart = todayIst.atStartOfDay(IstClock.IST_ZONE).toOffsetDateTime();
        OffsetDateTime dayEnd = todayIst.plusDays(1).atStartOfDay(IstClock.IST_ZONE).toOffsetDateTime();
        long sentToday = otpRepository.countRequestsInWindow(email, dayStart, dayEnd);
        if (sentToday >= otpDailyLimit) {
            throw new TooManyRequestsException(
                    "Daily email verification code limit reached for this email. Please try again tomorrow or sign up with Google."
            );
        }

        otpRepository.invalidateUnusedByEmail(email, now);

        String otpCode = String.format(Locale.ROOT, "%06d", SECURE_RANDOM.nextInt(1_000_000));
        EmailVerificationOtp entity = new EmailVerificationOtp();
        entity.setEmail(email);
        entity.setOtpHash(HashUtil.sha256Hex(otpCode + ":" + email));
        entity.setAttemptCount(0);
        entity.setExpiresAt(now.plusMinutes(otpExpirationMinutes));
        otpRepository.save(entity);

        return new PendingOtpEmail(email, otpCode, otpExpirationMinutes);
    }

    @Transactional(noRollbackFor = {BadRequestException.class, TooManyRequestsException.class})
    public VerifyEmailOtpResponse verifyOtp(VerifyEmailOtpRequest request) {
        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmail(email)) {
            throw new ConflictException("An account with this email already exists. Please sign in instead.");
        }

        OffsetDateTime now = IstClock.now();
        EmailVerificationOtp latest = otpRepository.findFirstByEmailOrderByCreatedAtDesc(email)
                .orElseThrow(() -> new BadRequestException("Please send a verification code to your email first."));

        if (latest.getUsedAt() != null || latest.getExpiresAt().isBefore(now)) {
            throw new BadRequestException("Verification code has expired or is no longer valid. Please request a new code.");
        }

        if (latest.getVerifiedAt() != null) {
            throw new BadRequestException("This verification code was already used. Please request a new code if you changed details.");
        }

        String candidateHash = HashUtil.sha256Hex(request.otpCode().trim() + ":" + email);
        if (!candidateHash.equals(latest.getOtpHash())) {
            int nextAttempts = latest.getAttemptCount() + 1;
            latest.setAttemptCount(nextAttempts);
            if (nextAttempts >= MAX_ATTEMPTS) {
                latest.setUsedAt(now);
                otpRepository.save(latest);
                throw new TooManyRequestsException("Too many incorrect verification attempts. Please request a new code.");
            }
            otpRepository.save(latest);
            throw new BadRequestException("Incorrect verification code. Please check your inbox and try again.");
        }

        byte[] proofBytes = new byte[32];
        SECURE_RANDOM.nextBytes(proofBytes);
        String verificationToken = Base64.getUrlEncoder().withoutPadding().encodeToString(proofBytes);

        latest.setProofTokenHash(HashUtil.sha256Hex(verificationToken));
        latest.setVerifiedAt(now);
        latest.setExpiresAt(now.plusMinutes(proofExpirationMinutes));
        otpRepository.save(latest);

        return new VerifyEmailOtpResponse(
                email,
                verificationToken,
                "Email verified successfully. You will not be asked for email OTP again when signing in."
        );
    }

    @Transactional
    public void consumeVerificationProof(String normalizedEmail, String rawVerificationToken) {
        if (!StringUtils.hasText(rawVerificationToken)) {
            throw new BadRequestException(
                    "Please verify your Login Email with the 6-digit email code before registering (or use Sign up with Google)."
            );
        }

        OffsetDateTime now = IstClock.now();
        String proofHash = HashUtil.sha256Hex(rawVerificationToken.trim());
        EmailVerificationOtp proof = otpRepository.findByProofTokenHash(proofHash)
                .orElseThrow(() -> new BadRequestException(
                        "Email verification has expired or is invalid. Please verify your email code again."
                ));

        if (!proof.getEmail().equals(normalizedEmail)
                || proof.getVerifiedAt() == null
                || proof.getUsedAt() != null
                || proof.getExpiresAt().isBefore(now)) {
            throw new BadRequestException(
                    "Email verification does not match this email or has expired. Please verify your email code again."
            );
        }

        int consumed = otpRepository.markProofUsedIfUnused(proof.getId(), now);
        if (consumed == 0) {
            throw new BadRequestException("Email verification token has already been used. Please verify your email again.");
        }
    }

    private String normalizeEmail(String rawEmail) {
        if (!StringUtils.hasText(rawEmail)) {
            throw new BadRequestException("Email address is required.");
        }
        return rawEmail.trim().toLowerCase(Locale.ROOT);
    }

    public record PendingOtpEmail(String recipientEmail, String otpCode, long expiresMinutes) {
    }
}
