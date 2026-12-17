package com.jpmc.midascore.entity;

import jakarta.persistence.*;

import java.time.Instant;

/**
 * Records authentication and authorization security events without storing secrets or tokens.
 */
@Entity
@Table(name = "security_audits")
public class SecurityAuditRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id")
    private Long userId;

    @Column(length = 50)
    private String username;

    @Column(name = "event_type", nullable = false, length = 40)
    private String eventType;

    @Column(nullable = false)
    private Instant timestamp;

    @Column(nullable = false, length = 20)
    private String outcome;

    @Column(name = "reason_code", length = 64)
    private String reasonCode;

    protected SecurityAuditRecord() {
    }

    public SecurityAuditRecord(
            Long userId,
            String username,
            String eventType,
            Instant timestamp,
            String outcome,
            String reasonCode) {
        this.userId = userId;
        this.username = username;
        this.eventType = eventType;
        this.timestamp = timestamp;
        this.outcome = outcome;
        this.reasonCode = reasonCode;
    }

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public String getUsername() {
        return username;
    }

    public String getEventType() {
        return eventType;
    }

    public Instant getTimestamp() {
        return timestamp;
    }

    public String getOutcome() {
        return outcome;
    }

    public String getReasonCode() {
        return reasonCode;
    }
}
