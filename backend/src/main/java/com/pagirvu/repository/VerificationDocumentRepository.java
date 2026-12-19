package com.pagirvu.repository;

import com.pagirvu.entity.VerificationDocument;
import com.pagirvu.enums.VerificationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface VerificationDocumentRepository extends JpaRepository<VerificationDocument, UUID> {
    List<VerificationDocument> findByProviderIdOrderByUploadedAtDesc(UUID providerId);
    List<VerificationDocument> findByProviderIdInOrderByUploadedAtDesc(Collection<UUID> providerIds);
    List<VerificationDocument> findByNgoIdOrderByUploadedAtDesc(UUID ngoId);
    Page<VerificationDocument> findByVerificationStatusOrderByUploadedAtAsc(VerificationStatus status, Pageable pageable);
}
