package com.pagirvu.repository;

import com.pagirvu.entity.ResourceRequirement;
import com.pagirvu.enums.DonationType;
import com.pagirvu.enums.RequirementStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ResourceRequirementRepository extends JpaRepository<ResourceRequirement, UUID> {
    List<ResourceRequirement> findByNgoIdOrderByCreatedAtDesc(UUID ngoId);
    List<ResourceRequirement> findByStatusOrderByCreatedAtDesc(RequirementStatus status);
    List<ResourceRequirement> findByDonationTypeOrderByCreatedAtDesc(DonationType donationType);
    List<ResourceRequirement> findAllByOrderByCreatedAtDesc();
}
