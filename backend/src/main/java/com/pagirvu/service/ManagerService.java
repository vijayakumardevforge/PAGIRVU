package com.pagirvu.service;

import com.pagirvu.dto.request.CreateAdminRequest;
import com.pagirvu.dto.request.UpdateAccountStatusRequest;
import com.pagirvu.dto.request.UpdateAdminRequest;
import com.pagirvu.dto.response.UserSummaryResponse;
import com.pagirvu.entity.User;
import com.pagirvu.enums.AccountStatus;
import com.pagirvu.enums.UserRole;
import com.pagirvu.exception.BadRequestException;
import com.pagirvu.exception.ConflictException;
import com.pagirvu.exception.ResourceNotFoundException;
import com.pagirvu.mapper.UserMapper;
import com.pagirvu.repository.RefreshTokenRepository;
import com.pagirvu.repository.UserRepository;
import com.pagirvu.util.PasswordPolicyValidator;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.UUID;

@Service
public class ManagerService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;
    private final UserMapper userMapper;

    public ManagerService(
            UserRepository userRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder,
            AuditLogService auditLogService,
            UserMapper userMapper
    ) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
        this.userMapper = userMapper;
    }

    @Transactional(readOnly = true)
    public List<UserSummaryResponse> listAdminAccounts() {
        return userRepository.findByRoleOrderByCreatedAtDesc(UserRole.ADMIN).stream()
                .map(userMapper::toSummary)
                .toList();
    }

    @Transactional
    public UserSummaryResponse createAdminAccount(UUID managerUserId, CreateAdminRequest request) {
        PasswordPolicyValidator.validateStrongPassword(request.password(), "Admin password");
        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account with email " + normalizedEmail + " already exists.");
        }

        User manager = userRepository.getReferenceById(managerUserId);
        User admin = new User();
        admin.setFullName(request.fullName().trim());
        admin.setEmail(normalizedEmail);
        admin.setPhoneNumber(request.phoneNumber().trim());
        admin.setPasswordHash(passwordEncoder.encode(request.password()));
        admin.setRole(UserRole.ADMIN);
        admin.setAccountStatus(AccountStatus.ACTIVE);

        User saved = userRepository.save(admin);
        auditLogService.logAction(
                manager,
                "ADMIN_CREATED",
                "USER",
                saved.getId().toString(),
                "Manager provisioned Admin account for " + saved.getEmail()
        );
        return userMapper.toSummary(saved);
    }

    @Transactional
    public UserSummaryResponse updateAdminAccount(UUID adminId, UUID managerUserId, UpdateAdminRequest request) {
        User target = findManagedAdmin(adminId);
        User manager = userRepository.getReferenceById(managerUserId);

        target.setFullName(request.fullName().trim());
        target.setPhoneNumber(request.phoneNumber().trim());
        User saved = userRepository.save(target);

        auditLogService.logAction(
                manager,
                "ADMIN_UPDATED",
                "USER",
                saved.getId().toString(),
                "Manager updated Admin profile for " + saved.getEmail()
        );
        return userMapper.toSummary(saved);
    }

    @Transactional
    public UserSummaryResponse updateAdminStatus(
            UUID adminId, UUID managerUserId, UpdateAccountStatusRequest request
    ) {
        User target = findManagedAdmin(adminId);
        User manager = userRepository.getReferenceById(managerUserId);

        target.setAccountStatus(request.accountStatus());
        User saved = userRepository.save(target);

        if (request.accountStatus() != AccountStatus.ACTIVE) {
            refreshTokenRepository.revokeAllByUserId(adminId);
        }

        auditLogService.logAction(
                manager,
                "ADMIN_STATUS_CHANGED",
                "USER",
                saved.getId().toString(),
                "Manager updated Admin account status to " + request.accountStatus().name()
                        + (StringUtils.hasText(request.reason()) ? ". Reason: " + request.reason().trim() : "")
        );
        return userMapper.toSummary(saved);
    }

    private User findManagedAdmin(UUID adminId) {
        User target = userRepository.findById(adminId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin account not found: " + adminId));
        if (target.getRole() != UserRole.ADMIN) {
            throw new BadRequestException("Manager Admin Management can only modify ADMIN accounts.");
        }
        return target;
    }
}
