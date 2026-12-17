package com.jpmc.midascore.service;

import com.jpmc.midascore.entity.SecurityAuditRecord;
import com.jpmc.midascore.repository.SecurityAuditRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;

/**
 * Persists security audit events in an independent transaction so failed logins
 * and denied access attempts survive rollbacks.
 */
@Service
public class SecurityAuditService {

    private final SecurityAuditRepository securityAuditRepository;
    private final Clock clock;

    public SecurityAuditService(SecurityAuditRepository securityAuditRepository, Clock clock) {
        this.securityAuditRepository = securityAuditRepository;
        this.clock = clock;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void record(Long userId, String username, String eventType, String outcome, String reasonCode) {
        SecurityAuditRecord entry = new SecurityAuditRecord(
                userId,
                username,
                eventType,
                Instant.now(clock),
                outcome,
                reasonCode
        );
        securityAuditRepository.save(entry);
    }
}
