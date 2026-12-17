package com.pagirvu.repository;

import com.pagirvu.entity.VisitorIpLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface VisitorIpLogRepository extends JpaRepository<VisitorIpLog, UUID> {

    Optional<VisitorIpLog> findByIpAddressAndDeviceName(String ipAddress, String deviceName);
}
