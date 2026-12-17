package com.jpmc.midascore.entity;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "chat_messages")
public class ChatMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "conversation_id", nullable = false, length = 64)
    private String conversationId;

    @Column(name = "message_role", nullable = false, length = 20)
    private String messageRole;

    @Column(name = "sanitized_content", nullable = false, length = 2000)
    private String sanitizedContent;

    @Enumerated(EnumType.STRING)
    @Column(length = 40)
    private FinancialIntent intent;

    @Column(name = "response_mode", length = 20)
    private String responseMode;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected ChatMessage() {
    }

    public ChatMessage(
            String conversationId,
            String messageRole,
            String sanitizedContent,
            FinancialIntent intent,
            String responseMode,
            Instant createdAt) {
        this.conversationId = conversationId;
        this.messageRole = messageRole;
        this.sanitizedContent = sanitizedContent;
        this.intent = intent;
        this.responseMode = responseMode;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public String getConversationId() {
        return conversationId;
    }

    public String getMessageRole() {
        return messageRole;
    }

    public String getSanitizedContent() {
        return sanitizedContent;
    }

    public FinancialIntent getIntent() {
        return intent;
    }

    public String getResponseMode() {
        return responseMode;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
