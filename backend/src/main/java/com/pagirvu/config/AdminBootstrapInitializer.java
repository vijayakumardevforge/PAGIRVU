package com.pagirvu.config;

import com.pagirvu.entity.AuditLog;
import com.pagirvu.entity.User;
import com.pagirvu.enums.AccountStatus;
import com.pagirvu.enums.UserRole;
import com.pagirvu.repository.AuditLogRepository;
import com.pagirvu.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.annotation.Order;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Component
@Order(1)
public class AdminBootstrapInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrapInitializer.class);

    private final UserRepository userRepository;
    private final AuditLogRepository auditLogRepository;
    private final PasswordEncoder passwordEncoder;

    private final String adminEmail;
    private final String adminPassword;
    private final String adminFullName;
    private final String adminPhone;

    private final String managerEmail;
    private final String managerPassword;
    private final String managerFullName;
    private final String managerPhone;

    public AdminBootstrapInitializer(
            UserRepository userRepository,
            AuditLogRepository auditLogRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin-bootstrap.email:}") String adminEmail,
            @Value("${app.admin-bootstrap.password:}") String adminPassword,
            @Value("${app.admin-bootstrap.full-name:Pagirvu Platform Admin}") String adminFullName,
            @Value("${app.admin-bootstrap.phone:+919840000001}") String adminPhone,
            @Value("${app.manager-bootstrap.email:}") String managerEmail,
            @Value("${app.manager-bootstrap.password:}") String managerPassword,
            @Value("${app.manager-bootstrap.full-name:Pagirvu Manager / Owner}") String managerFullName,
            @Value("${app.manager-bootstrap.phone:+919840000002}") String managerPhone
    ) {
        this.userRepository = userRepository;
        this.auditLogRepository = auditLogRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
        this.adminFullName = adminFullName;
        this.adminPhone = adminPhone;
        this.managerEmail = managerEmail;
        this.managerPassword = managerPassword;
        this.managerFullName = managerFullName;
        this.managerPhone = managerPhone;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        provisionStaffAccount(
                adminEmail,
                adminPassword,
                adminFullName,
                adminPhone,
                "Pagirvu Platform Admin",
                "+919840000001",
                UserRole.ADMIN,
                "ADMIN_BOOTSTRAPPED",
                "Initial administrator provisioned via protected environment configuration."
        );
        provisionStaffAccount(
                managerEmail,
                managerPassword,
                managerFullName,
                managerPhone,
                "Pagirvu Manager / Owner",
                "+919840000002",
                UserRole.MANAGER_OWNER,
                "MANAGER_BOOTSTRAPPED",
                "Initial Manager / Owner provisioned via protected environment configuration."
        );
    }

    private void provisionStaffAccount(
            String email,
            String rawPassword,
            String fullName,
            String phone,
            String defaultFullName,
            String defaultPhone,
            UserRole role,
            String auditAction,
            String auditDescription
    ) {
        if (!StringUtils.hasText(email) || !StringUtils.hasText(rawPassword)) {
            return;
        }
        String normalizedEmail = email.trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            return;
        }

        User staffUser = new User();
        staffUser.setFullName(StringUtils.hasText(fullName) ? fullName.trim() : defaultFullName);
        staffUser.setEmail(normalizedEmail);
        staffUser.setPhoneNumber(StringUtils.hasText(phone) ? phone.trim() : defaultPhone);
        staffUser.setPasswordHash(passwordEncoder.encode(rawPassword));
        staffUser.setRole(role);
        staffUser.setAccountStatus(AccountStatus.ACTIVE);
        User saved = userRepository.save(staffUser);

        AuditLog logEntry = new AuditLog();
        logEntry.setActorUser(saved);
        logEntry.setAction(auditAction);
        logEntry.setTargetEntity("USER");
        logEntry.setTargetId(saved.getId().toString());
        logEntry.setDescription(auditDescription);
        auditLogRepository.save(logEntry);

        log.info("Provisioned initial {} account for {}", role.name(), normalizedEmail);
    }
}
