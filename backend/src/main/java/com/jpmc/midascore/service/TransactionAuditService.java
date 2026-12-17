package com.jpmc.midascore.service;

import com.jpmc.midascore.component.DatabaseConduit;
import com.jpmc.midascore.entity.TransactionAuditRecord;
import com.jpmc.midascore.entity.TransactionStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Persists rejected or failed transaction attempts in an independent transaction
 * so audit history survives settlement rollbacks.
 */
@Service
public class TransactionAuditService {

    private final DatabaseConduit databaseConduit;

    public TransactionAuditService(DatabaseConduit databaseConduit) {
        this.databaseConduit = databaseConduit;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void recordAttempt(
            String transactionId,
            Long senderId,
            Long recipientId,
            BigDecimal amount,
            TransactionStatus status,
            String failureReason) {
        TransactionAuditRecord record = new TransactionAuditRecord(
                transactionId,
                senderId,
                recipientId,
                amount,
                status,
                failureReason,
                Instant.now()
        );
        databaseConduit.saveAudit(record);
    }
}
