package com.jpmc.midascore.entity;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "chat_conversations")
public class ChatConversation {

    @Id
    @Column(length = 64)
    private String id;

    @Column(name = "owner_user_id", nullable = false)
    private Long ownerUserId;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(name = "last_intent", length = 40)
    @Enumerated(EnumType.STRING)
    private FinancialIntent lastIntent;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected ChatConversation() {
    }

    public ChatConversation(Long ownerUserId, String title, Instant now) {
        this.id = UUID.randomUUID().toString();
        this.ownerUserId = ownerUserId;
        this.title = title;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public String getId() {
        return id;
    }

    public Long getOwnerUserId() {
        return ownerUserId;
    }

    public String getTitle() {
        return title;
    }

    public FinancialIntent getLastIntent() {
        return lastIntent;
    }

    public void setLastIntent(FinancialIntent lastIntent, Instant now) {
        this.lastIntent = lastIntent;
        this.updatedAt = now;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
