package com.pagirvu.repository;

import com.pagirvu.entity.NgoPaymentDetails;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface NgoPaymentDetailsRepository extends JpaRepository<NgoPaymentDetails, UUID> {
    @Query("SELECT p FROM NgoPaymentDetails p JOIN FETCH p.ngo WHERE p.ngo.id = :ngoId")
    Optional<NgoPaymentDetails> findByNgoId(@Param("ngoId") UUID ngoId);

    @Query("SELECT p FROM NgoPaymentDetails p JOIN FETCH p.ngo WHERE p.ngo.id IN :ngoIds")
    List<NgoPaymentDetails> findByNgoIdIn(@Param("ngoIds") Collection<UUID> ngoIds);

    @Query("SELECT p FROM NgoPaymentDetails p JOIN FETCH p.ngo")
    List<NgoPaymentDetails> findAllWithNgo();
}
