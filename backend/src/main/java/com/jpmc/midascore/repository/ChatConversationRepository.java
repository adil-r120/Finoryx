package com.jpmc.midascore.repository;

import com.jpmc.midascore.entity.ChatConversation;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.Optional;

public interface ChatConversationRepository extends JpaRepository<ChatConversation, String> {
    Page<ChatConversation> findByOwnerUserIdOrderByUpdatedAtDesc(Long ownerUserId, Pageable pageable);

    Optional<ChatConversation> findByIdAndOwnerUserId(String id, Long ownerUserId);

    long deleteByUpdatedAtBefore(Instant cutoff);
}
