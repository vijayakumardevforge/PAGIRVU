package com.pagirvu.mapper;

import com.pagirvu.dto.response.DistrictResponse;
import com.pagirvu.entity.District;
import org.springframework.stereotype.Component;

@Component
public class DistrictMapper {

    public DistrictResponse toResponse(District district) {
        if (district == null) {
            return null;
        }
        return new DistrictResponse(
                district.getId(),
                district.getDistrictName(),
                district.getDistrictCode()
        );
    }
}
