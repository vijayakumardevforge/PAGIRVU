package com.pagirvu.repository;

import com.pagirvu.entity.District;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DistrictRepository extends JpaRepository<District, UUID> {
    List<District> findAllByOrderByDistrictNameAsc();
    Optional<District> findByDistrictNameIgnoreCase(String districtName);
    Optional<District> findByDistrictCodeIgnoreCase(String districtCode);
}
