package com.pagirvu.repository;

import com.pagirvu.entity.EventProviderDetails;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EventProviderDetailsRepository extends JpaRepository<EventProviderDetails, UUID> {
    Optional<EventProviderDetails> findByProviderId(UUID providerId);
    List<EventProviderDetails> findByProviderIdIn(Collection<UUID> providerIds);
}
