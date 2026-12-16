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
import java.util.UUID;

@Service
public class DistrictService {

    private final DistrictRepository districtRepository;
    private final DistrictMapper districtMapper;

    public DistrictService(DistrictRepository districtRepository, DistrictMapper districtMapper) {
        this.districtRepository = districtRepository;
        this.districtMapper = districtMapper;
    }

    @Transactional(readOnly = true)
    public List<DistrictResponse> getAllDistricts() {
        return districtRepository.findAllByOrderByDistrictNameAsc()
                .stream()
                .map(districtMapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public District resolveDistrict(UUID districtId, String districtName) {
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
}
