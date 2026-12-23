package com.pagirvu.repository;

import com.pagirvu.entity.User;
import com.pagirvu.enums.AccountStatus;
import com.pagirvu.enums.UserRole;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    Optional<User> findByGoogleSub(String googleSub);
    List<User> findByRoleOrderByCreatedAtDesc(UserRole role);
    Page<User> findByRole(UserRole role, Pageable pageable);
    Page<User> findByAccountStatus(AccountStatus accountStatus, Pageable pageable);
    Page<User> findByRoleAndAccountStatus(UserRole role, AccountStatus accountStatus, Pageable pageable);
}
