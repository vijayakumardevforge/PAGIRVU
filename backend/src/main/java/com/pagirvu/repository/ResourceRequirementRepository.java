package com.pagirvu.repository;

import com.pagirvu.entity.ResourceRequirement;
import com.pagirvu.enums.DonationType;
import com.pagirvu.enums.RequirementStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface ResourceRequirementRepository extends JpaRepository<ResourceRequirement, UUID> {
    List<ResourceRequirement> findByNgoIdOrderByCreatedAtDesc(UUID ngoId);
    List<ResourceRequirement> findByStatusOrderByCreatedAtDesc(RequirementStatus status);
    List<ResourceRequirement> findByDonationTypeOrderByCreatedAtDesc(DonationType donationType);
    List<ResourceRequirement> findAllByOrderByCreatedAtDesc();

    @Query("SELECT r FROM ResourceRequirement r JOIN FETCH r.ngo ORDER BY r.createdAt DESC")
    List<ResourceRequirement> findAllWithNgoOrderByCreatedAtDesc();

    @Query("SELECT r FROM ResourceRequirement r JOIN FETCH r.ngo WHERE r.ngo.id = :ngoId ORDER BY r.createdAt DESC")
    List<ResourceRequirement> findByNgoIdWithNgoOrderByCreatedAtDesc(@Param("ngoId") UUID ngoId);
}
