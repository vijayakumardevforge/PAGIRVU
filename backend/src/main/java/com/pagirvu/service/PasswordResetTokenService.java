package com.pagirvu.service;

import com.pagirvu.dto.request.ResetPasswordRequest;
import com.pagirvu.entity.PasswordResetToken;
import com.pagirvu.entity.User;
import com.pagirvu.enums.AccountStatus;
import com.pagirvu.enums.AuthProvider;
import com.pagirvu.exception.BadRequestException;
import com.pagirvu.exception.ResourceNotFoundException;
import com.pagirvu.exception.TooManyRequestsException;
import com.pagirvu.exception.UnauthorizedException;
import com.pagirvu.repository.PasswordResetTokenRepository;
import com.pagirvu.repository.RefreshTokenRepository;
import com.pagirvu.repository.UserRepository;
import com.pagirvu.util.HashUtil;
import com.pagirvu.util.IstClock;
import com.pagirvu.util.PasswordPolicyValidator;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.Locale;

@Service
public class PasswordResetTokenService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;
    private final String frontendBaseUrl;
    private final long resetExpirationMinutes;
    private final long resetDailyLimit;

    public PasswordResetTokenService(
            UserRepository userRepository,
            PasswordResetTokenRepository passwordResetTokenRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder,
            AuditLogService auditLogService,
            @Value("${app.mail.frontend-base-url:http://localhost:3000}") String frontendBaseUrl,
            @Value("${app.mail.reset-expiration-minutes:15}") long resetExpirationMinutes,
            @Value("${app.mail.reset-daily-limit:2}") long resetDailyLimit
    ) {
        this.userRepository = userRepository;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
        String base = StringUtils.hasText(frontendBaseUrl) ? frontendBaseUrl.trim() : "http://localhost:3000";
        this.frontendBaseUrl = base.replaceAll("/+$", "");
        this.resetExpirationMinutes = Math.max(5L, resetExpirationMinutes);
        this.resetDailyLimit = Math.max(1L, resetDailyLimit);
    }

    @Transactional
    public PendingResetEmail createResetToken(String rawEmail) {
        if (!StringUtils.hasText(rawEmail)) {
            throw new BadRequestException("Email address is required.");
        }
        String normalizedEmail = rawEmail.trim().toLowerCase(Locale.ROOT);
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No Pagirvu account is registered with this email address."
                ));

        if (user.getAccountStatus() != AccountStatus.ACTIVE) {
            throw new UnauthorizedException("Account is currently " + user.getAccountStatus().name() + ".");
        }

        OffsetDateTime now = IstClock.now();
        LocalDate todayIst = IstClock.today();
        OffsetDateTime dayStart = todayIst.atStartOfDay(IstClock.IST_ZONE).toOffsetDateTime();
        OffsetDateTime dayEnd = todayIst.plusDays(1).atStartOfDay(IstClock.IST_ZONE).toOffsetDateTime();

        long usedToday = passwordResetTokenRepository.countRequestsInWindow(user.getId(), dayStart, dayEnd);
        if (usedToday >= resetDailyLimit) {
            throw new TooManyRequestsException(
                    "Your forgot password limit has ended for today. Please come back tomorrow."
            );
        }

        passwordResetTokenRepository.invalidateUnusedByUserId(user.getId(), now);

        byte[] randomBytes = new byte[32];
        SECURE_RANDOM.nextBytes(randomBytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);

        PasswordResetToken entity = new PasswordResetToken();
        entity.setUser(user);
        entity.setTokenHash(HashUtil.sha256Hex(rawToken));
        entity.setExpiresAt(now.plusMinutes(resetExpirationMinutes));
        passwordResetTokenRepository.save(entity);

        auditLogService.logAction(
                user,
                "USER_PASSWORD_RESET_REQUESTED",
                "USER",
                user.getId().toString(),
                "Issued single-use password reset link."
        );

        String resetLink = frontendBaseUrl + "/reset-password?token="
                + URLEncoder.encode(rawToken, StandardCharsets.UTF_8);
        return new PendingResetEmail(normalizedEmail, user.getFullName(), resetLink, resetExpirationMinutes);
    }

    @Transactional
    public void completePasswordReset(ResetPasswordRequest request) {
        String rawToken = request.token() == null ? "" : request.token().trim();
        String newPassword = request.newPassword();
        if (!StringUtils.hasText(rawToken)) {
            throw new BadRequestException("Password reset token is required.");
        }
        PasswordPolicyValidator.validateStrongPassword(newPassword, "New password");

        OffsetDateTime now = IstClock.now();
        PasswordResetToken resetToken = passwordResetTokenRepository.findByTokenHash(HashUtil.sha256Hex(rawToken))
                .orElseThrow(() -> new BadRequestException("This password reset link is invalid or has expired. Please request a new one."));

        if (resetToken.getUsedAt() != null || resetToken.getExpiresAt().isBefore(now)) {
            throw new BadRequestException("This password reset link is invalid or has expired. Please request a new one.");
        }

        int claimed = passwordResetTokenRepository.markUsedIfUnused(resetToken.getId(), now);
        if (claimed == 0) {
            throw new BadRequestException("This password reset link has already been used. Please request a new one.");
        }

        User user = resetToken.getUser();
        if (user.getAccountStatus() != AccountStatus.ACTIVE) {
            throw new UnauthorizedException("Account is currently " + user.getAccountStatus().name() + ".");
        }

        user.setPasswordHash(passwordEncoder.encode(newPassword));
        if (user.getAuthProvider() == AuthProvider.GOOGLE || StringUtils.hasText(user.getGoogleSub())) {
            user.setAuthProvider(AuthProvider.HYBRID);
        }
        userRepository.save(user);

        passwordResetTokenRepository.invalidateUnusedByUserId(user.getId(), now);
        refreshTokenRepository.revokeAllByUserId(user.getId());

        auditLogService.logAction(
                user,
                "USER_PASSWORD_RESET",
                "USER",
                user.getId().toString(),
                "Completed password reset via email verification link."
        );
    }

    public record PendingResetEmail(
            String recipientEmail,
            String recipientName,
            String resetLink,
            long expiresMinutes
    ) {
    }
}
