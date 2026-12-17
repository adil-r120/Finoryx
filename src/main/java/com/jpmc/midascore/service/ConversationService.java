package com.jpmc.midascore.service;

import com.jpmc.midascore.dto.assistant.ChatMessageResponse;
import com.jpmc.midascore.dto.assistant.ConversationResponse;
import com.jpmc.midascore.entity.ChatConversation;
import com.jpmc.midascore.entity.ChatMessage;
import com.jpmc.midascore.entity.FinancialIntent;
import com.jpmc.midascore.exception.AccountNotFoundException;
import com.jpmc.midascore.repository.ChatConversationRepository;
import com.jpmc.midascore.repository.ChatMessageRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.regex.Pattern;

@Service
public class ConversationService {

    private static final Pattern BEARER_PATTERN = Pattern.compile("(?i)Bearer\\s+[A-Za-z0-9\\-_\\.]+");

    private final ChatConversationRepository conversationRepository;
    private final ChatMessageRepository messageRepository;
    private final Clock clock;
    private final int maxContextMessages;
    private final int retentionDays;

    public ConversationService(
            ChatConversationRepository conversationRepository,
            ChatMessageRepository messageRepository,
            Clock clock,
            @Value("${ai.assistant.max-context-messages:10}") int maxContextMessages,
            @Value("${ai.assistant.retention-days:30}") int retentionDays) {
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.clock = clock;
        this.maxContextMessages = maxContextMessages;
        this.retentionDays = retentionDays;
    }

    @Transactional
    public ChatConversation getOrCreateConversation(Long ownerUserId, String conversationId, String initialTitle) {
        if (conversationId != null && !conversationId.isBlank()) {
            return conversationRepository.findByIdAndOwnerUserId(conversationId.trim(), ownerUserId)
                    .orElseThrow(() -> new AccountNotFoundException("Conversation not found: " + conversationId));
        }
        String safeTitle = sanitize(initialTitle);
        if (safeTitle.length() > 80) {
            safeTitle = safeTitle.substring(0, 80);
        }
        return conversationRepository.save(new ChatConversation(ownerUserId, safeTitle, Instant.now(clock)));
    }

    @Transactional
    public void appendMessage(
            ChatConversation conversation,
            String role,
            String content,
            FinancialIntent intent,
            String responseMode) {
        Instant now = Instant.now(clock);
        messageRepository.save(new ChatMessage(
                conversation.getId(), role, sanitize(content), intent, responseMode, now));
        if (intent != null && intent != FinancialIntent.UNSUPPORTED) {
            conversation.setLastIntent(intent, now);
            conversationRepository.save(conversation);
        }
        // Keep only the most recent maxContextMessages * 2 rows per conversation if needed
        List<ChatMessage> all = messageRepository.findByConversationIdOrderByCreatedAtAscIdAsc(conversation.getId());
        int cap = maxContextMessages * 2;
        if (all.size() > cap) {
            messageRepository.deleteAll(all.subList(0, all.size() - cap));
        }
    }

    public Page<ConversationResponse> listConversations(Long ownerUserId, int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50));
        return conversationRepository.findByOwnerUserIdOrderByUpdatedAtDesc(ownerUserId, pageable)
                .map(c -> new ConversationResponse(
                        c.getId(),
                        c.getTitle(),
                        c.getLastIntent() != null ? c.getLastIntent().name() : null,
                        c.getCreatedAt(),
                        c.getUpdatedAt(),
                        List.of()
                ));
    }

    public ConversationResponse getConversation(Long ownerUserId, String conversationId) {
        ChatConversation c = conversationRepository.findByIdAndOwnerUserId(conversationId, ownerUserId)
                .orElseThrow(() -> new AccountNotFoundException("Conversation not found: " + conversationId));
        List<ChatMessageResponse> msgs = messageRepository.findByConversationIdOrderByCreatedAtAscIdAsc(c.getId())
                .stream()
                .map(m -> new ChatMessageResponse(
                        m.getId(),
                        m.getMessageRole(),
                        m.getSanitizedContent(),
                        m.getIntent() != null ? m.getIntent().name() : null,
                        m.getResponseMode(),
                        m.getCreatedAt()))
                .toList();
        return new ConversationResponse(
                c.getId(),
                c.getTitle(),
                c.getLastIntent() != null ? c.getLastIntent().name() : null,
                c.getCreatedAt(),
                c.getUpdatedAt(),
                msgs
        );
    }

    @Transactional
    public void deleteConversation(Long ownerUserId, String conversationId) {
        ChatConversation c = conversationRepository.findByIdAndOwnerUserId(conversationId, ownerUserId)
                .orElseThrow(() -> new AccountNotFoundException("Conversation not found: " + conversationId));
        messageRepository.deleteByConversationId(c.getId());
        conversationRepository.delete(c);
    }

    @Transactional
    public long purgeExpiredConversations() {
        Instant cutoff = Instant.now(clock).minus(retentionDays, ChronoUnit.DAYS);
        return conversationRepository.deleteByUpdatedAtBefore(cutoff);
    }

    public String sanitize(String input) {
        if (input == null) {
            return "";
        }
        String redacted = BEARER_PATTERN.matcher(input).replaceAll("Bearer [REDACTED]");
        return redacted.length() > 2000 ? redacted.substring(0, 2000) : redacted;
    }
}
