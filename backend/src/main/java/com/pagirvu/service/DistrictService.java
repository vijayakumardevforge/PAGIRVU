package com.pagirvu.service;

import com.pagirvu.dto.response.DistrictResponse;
import com.pagirvu.entity.District;
import com.pagirvu.exception.BadRequestException;
import com.pagirvu.exception.ResourceNotFoundException;
import com.pagirvu.mapper.DistrictMapper;
import com.pagirvu.repository.DistrictRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class DistrictService {

    private final DistrictRepository districtRepository;
    private final DistrictMapper districtMapper;
    private volatile DistrictCache cachedDistricts;

    public DistrictService(DistrictRepository districtRepository, DistrictMapper districtMapper) {
        this.districtRepository = districtRepository;
        this.districtMapper = districtMapper;
    }

    @Transactional(readOnly = true)
    public List<DistrictResponse> getAllDistricts() {
        return getOrLoadCache().responses();
    }

    @Transactional(readOnly = true)
    public District resolveDistrict(UUID districtId, String districtName) {
        UUID cachedId = lookupCachedDistrictId(districtId, districtName);
        if (cachedId != null) {
            return districtRepository.findById(cachedId)
                    .orElseThrow(() -> new ResourceNotFoundException("Tamil Nadu district not found for id: " + cachedId));
        }
        if (districtId != null) {
            return districtRepository.findById(districtId)
                    .orElseThrow(() -> new ResourceNotFoundException("Tamil Nadu district not found for id: " + districtId));
        }
        if (StringUtils.hasText(districtName)) {
            return districtRepository.findByDistrictNameIgnoreCase(districtName.trim())
                    .orElseThrow(() -> new BadRequestException("Unsupported Tamil Nadu district: " + districtName.trim()));
        }
        throw new BadRequestException("A valid Tamil Nadu district (districtId or districtName) is required.");
    }

    /**
     * Resolves a District JPA proxy by PK reference using the in-memory district cache so write
     * transactions (e.g., registration) assign the district FK without hitting the database.
     */
    @Transactional(readOnly = true)
    public District resolveDistrictReference(UUID districtId, String districtName) {
        UUID cachedId = lookupCachedDistrictId(districtId, districtName);
        if (cachedId != null) {
            return districtRepository.getReferenceById(cachedId);
        }
        return resolveDistrict(districtId, districtName);
    }

    private UUID lookupCachedDistrictId(UUID districtId, String districtName) {
        DistrictCache cache = getOrLoadCache();
        if (districtId != null) {
            DistrictResponse match = cache.byId().get(districtId);
            if (match != null) {
                return match.id();
            }
            throw new ResourceNotFoundException("Tamil Nadu district not found for id: " + districtId);
        }
        if (StringUtils.hasText(districtName)) {
            DistrictResponse match = cache.byLowerName().get(districtName.trim().toLowerCase(Locale.ROOT));
            if (match != null) {
                return match.id();
            }
            if (!cache.responses().isEmpty()) {
                throw new BadRequestException("Unsupported Tamil Nadu district: " + districtName.trim());
            }
        }
        return null;
    }

    private DistrictCache getOrLoadCache() {
        DistrictCache current = this.cachedDistricts;
        if (current != null && !current.responses().isEmpty()) {
            return current;
        }
        List<DistrictResponse> loaded = districtRepository.findAllByOrderByDistrictNameAsc()
                .stream()
                .map(districtMapper::toResponse)
                .toList();
        Map<UUID, DistrictResponse> byId = loaded.stream()
                .collect(Collectors.toUnmodifiableMap(DistrictResponse::id, d -> d));
        Map<String, DistrictResponse> byLowerName = loaded.stream()
                .collect(Collectors.toUnmodifiableMap(
                        d -> d.districtName().trim().toLowerCase(Locale.ROOT),
                        d -> d
                ));
        DistrictCache rebuilt = new DistrictCache(loaded, byId, byLowerName);
        if (!loaded.isEmpty()) {
            this.cachedDistricts = rebuilt;
        }
        return rebuilt;
    }

    private record DistrictCache(
            List<DistrictResponse> responses,
            Map<UUID, DistrictResponse> byId,
            Map<String, DistrictResponse> byLowerName
    ) {
    }
}
