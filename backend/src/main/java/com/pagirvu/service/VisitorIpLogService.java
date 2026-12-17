package com.pagirvu.service;

import com.pagirvu.dto.request.RecordVisitorEntryRequest;
import com.pagirvu.entity.VisitorIpLog;
import com.pagirvu.repository.VisitorIpLogRepository;
import com.pagirvu.util.ClientIpExtractor;
import com.pagirvu.util.IstClock;
import com.pagirvu.util.VisitorDeviceParser;
import com.pagirvu.util.VisitorDeviceParser.ParsedDevice;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class VisitorIpLogService {

    private static final Duration CACHE_COOLDOWN = Duration.ofMinutes(2);
    private static final int MAX_CACHE_SIZE = 4096;

    private final VisitorIpLogRepository visitorIpLogRepository;
    private final TransactionTemplate transactionTemplate;
    private final Map<String, Instant> recentPairs = new ConcurrentHashMap<>();

    public VisitorIpLogService(
            VisitorIpLogRepository visitorIpLogRepository,
            PlatformTransactionManager transactionManager
    ) {
        this.visitorIpLogRepository = visitorIpLogRepository;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    public void recordVisit(HttpServletRequest httpRequest, RecordVisitorEntryRequest hint) {
        String userAgent = httpRequest != null ? httpRequest.getHeader("User-Agent") : null;
        if (VisitorDeviceParser.isAutomatedHealthCheck(userAgent)) {
            return;
        }

        String ipAddress = ClientIpExtractor.extractClientIp(httpRequest);
        ParsedDevice parsed = VisitorDeviceParser.parse(userAgent, hint);
        String cacheKey = ipAddress + "|" + parsed.deviceName();

        Instant nowInstant = Instant.now();
        Instant lastSeen = recentPairs.get(cacheKey);
        if (lastSeen != null && Duration.between(lastSeen, nowInstant).compareTo(CACHE_COOLDOWN) < 0) {
            return;
        }

        try {
            transactionTemplate.executeWithoutResult(status -> {
                Optional<VisitorIpLog> existing = visitorIpLogRepository.findByIpAddressAndDeviceName(
                        ipAddress,
                        parsed.deviceName()
                );
                if (existing.isPresent()) {
                    VisitorIpLog row = existing.get();
                    row.setLastVisitedAt(IstClock.now());
                    row.setVisitCount(row.getVisitCount() + 1L);
                    if (parsed.browserName() != null) {
                        row.setBrowserName(parsed.browserName());
                    }
                    if (parsed.osName() != null) {
                        row.setOsName(parsed.osName());
                    }
                    if (parsed.rawUserAgent() != null) {
                        row.setUserAgent(parsed.rawUserAgent());
                    }
                    visitorIpLogRepository.save(row);
                    return;
                }

                VisitorIpLog log = new VisitorIpLog();
                log.setIpAddress(ipAddress);
                log.setDeviceName(parsed.deviceName());
                log.setDeviceType(parsed.deviceType());
                log.setOsName(parsed.osName());
                log.setBrowserName(parsed.browserName());
                log.setUserAgent(parsed.rawUserAgent());
                log.setVisitCount(1L);
                visitorIpLogRepository.saveAndFlush(log);
            });
            rememberPair(cacheKey, nowInstant);
        } catch (DataIntegrityViolationException concurrentInsert) {
            // Concurrent visit with the exact same (ip_address, device_name): deduplicate cleanly without failing.
            rememberPair(cacheKey, nowInstant);
        }
    }

    private void rememberPair(String cacheKey, Instant now) {
        if (recentPairs.size() >= MAX_CACHE_SIZE) {
            recentPairs.clear();
        }
        recentPairs.put(cacheKey, now);
    }
}
