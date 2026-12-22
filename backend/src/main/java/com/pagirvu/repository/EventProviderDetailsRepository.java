package com.pagirvu.repository;

import com.pagirvu.entity.EventProviderDetails;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EventProviderDetailsRepository extends JpaRepository<EventProviderDetails, UUID> {
    @EntityGraph(attributePaths = {"district"})
    Optional<EventProviderDetails> findByProviderId(UUID providerId);

    @EntityGraph(attributePaths = {"district"})
    List<EventProviderDetails> findByProviderIdIn(Collection<UUID> providerIds);

    @Query("SELECT e FROM EventProviderDetails e JOIN FETCH e.district")
    List<EventProviderDetails> findAllWithDistrict();
}
