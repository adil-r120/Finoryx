package com.jpmc.midascore.service;

import com.jpmc.midascore.component.DatabaseConduit;
import com.jpmc.midascore.component.IncentiveClient;
import com.jpmc.midascore.entity.FraudPrediction;
import com.jpmc.midascore.entity.TransactionRecord;
import com.jpmc.midascore.entity.TransactionStatus;
import com.jpmc.midascore.exception.AccountNotFoundException;
import com.jpmc.midascore.exception.ConcurrentTransactionException;
import com.jpmc.midascore.exception.DuplicateTransactionException;
import com.jpmc.midascore.exception.InsufficientBalanceException;
import com.jpmc.midascore.exception.InvalidTransactionException;
import com.jpmc.midascore.foundation.Transaction;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;

/**
 * Coordinates transaction validation, idempotency, external incentive lookup,
 * and atomic settlement with bounded optimistic-lock retries.
 */
@Service
public class TransactionService {
    private static final Logger logger = LoggerFactory.getLogger(TransactionService.class);
    private static final int MAX_OPTIMISTIC_LOCK_RETRIES = 3;

    private final DatabaseConduit databaseConduit;
    private final IncentiveClient incentiveClient;
    private final TransactionValidationService validationService;
    private final SettlementService settlementService;
    private final TransactionAuditService auditService;
    private final FraudDetectionService fraudDetectionService;

    public TransactionService(
            DatabaseConduit databaseConduit,
            IncentiveClient incentiveClient,
            TransactionValidationService validationService,
            SettlementService settlementService,
            TransactionAuditService auditService,
            FraudDetectionService fraudDetectionService) {
        this.databaseConduit = databaseConduit;
        this.incentiveClient = incentiveClient;
        this.validationService = validationService;
        this.settlementService = settlementService;
        this.auditService = auditService;
        this.fraudDetectionService = fraudDetectionService;
    }

    public TransactionRecord processRestTransaction(
            Long senderId,
            Long recipientId,
            BigDecimal amount,
            String requestedTransactionId,
            String idempotencyKey) {
        String transactionId = (requestedTransactionId != null && !requestedTransactionId.isBlank())
                ? requestedTransactionId.trim()
                : UUID.randomUUID().toString();
        String normalizedIdempotencyKey = (idempotencyKey != null && !idempotencyKey.isBlank())
                ? idempotencyKey.trim()
                : null;

        return executeTransaction(transactionId, normalizedIdempotencyKey, senderId, recipientId, amount, false);
    }

    public TransactionRecord processKafkaTransaction(
            String transactionId,
            Long senderId,
            Long recipientId,
            BigDecimal amount) {
        return executeTransaction(transactionId, null, senderId, recipientId, amount, true);
    }

    private TransactionRecord executeTransaction(
            String transactionId,
            String idempotencyKey,
            Long senderId,
            Long recipientId,
            BigDecimal rawAmount,
            boolean returnExistingOnDuplicateId) {
        Instant createdAt = Instant.now();
        logger.info("Received transactionId={}, senderId={}, recipientId={}, amount={}",
                transactionId, senderId, recipientId, rawAmount);

        BigDecimal normalizedAmount;
        try {
            normalizedAmount = validationService.validateTransaction(senderId, recipientId, rawAmount);
        } catch (InvalidTransactionException e) {
            logger.warn("Rejected transactionId={}: {}", transactionId, e.getMessage());
            auditService.recordAttempt(transactionId, senderId, recipientId, rawAmount, TransactionStatus.REJECTED, e.getMessage());
            throw e;
        }

        String requestHash = computeRequestHash(senderId, recipientId, normalizedAmount);

        // Check REST idempotency key before doing any external or write work
        if (idempotencyKey != null) {
            Optional<TransactionRecord> existingByKey = databaseConduit.findByIdempotencyKey(idempotencyKey);
            if (existingByKey.isPresent()) {
                TransactionRecord existing = existingByKey.get();
                if (requestHash.equals(existing.getRequestHash())) {
                    logger.warn("Duplicate request for idempotencyKey={}, returning existing transactionId={}",
                            idempotencyKey, existing.getTransactionId());
                    return existing;
                }
                String msg = "Idempotency-Key '" + idempotencyKey + "' was already used with a different transaction payload.";
                logger.warn("Conflicting idempotencyKey={}: {}", idempotencyKey, msg);
                throw new DuplicateTransactionException(msg);
            }
        }

        // Check transactionId uniqueness (e.g. Kafka redelivery or explicit client transactionId)
        Optional<TransactionRecord> existingByTxId = databaseConduit.findByTransactionId(transactionId);
        if (existingByTxId.isPresent()) {
            if (returnExistingOnDuplicateId) {
                logger.warn("Duplicate Kafka event detected for transactionId={}, skipping settlement", transactionId);
                return existingByTxId.get();
            }
            String msg = "Duplicate transaction ID: " + transactionId;
            logger.warn("Rejected duplicate transactionId={}", transactionId);
            throw new DuplicateTransactionException(msg);
        }

        try {
            validationService.validateAccountsAndBalance(senderId, recipientId, normalizedAmount);
        } catch (AccountNotFoundException | InsufficientBalanceException e) {
            logger.warn("Rejected transactionId={}: {}", transactionId, e.getMessage());
            auditService.recordAttempt(transactionId, senderId, recipientId, normalizedAmount, TransactionStatus.REJECTED, e.getMessage());
            throw e;
        }

        // Outbound HTTP calls executed outside the database transaction to avoid holding DB locks
        Transaction incentivePayload = new Transaction(senderId, recipientId, normalizedAmount.floatValue(), transactionId);
        BigDecimal incentiveAmount = incentiveClient.calculateIncentive(incentivePayload);
        FraudPrediction fraudPrediction = fraudDetectionService.evaluateOutsideTransaction(
                transactionId, normalizedAmount, createdAt);

        for (int attempt = 1; attempt <= MAX_OPTIMISTIC_LOCK_RETRIES; attempt++) {
            try {
                TransactionRecord settled = settlementService.settleTransaction(
                        transactionId,
                        idempotencyKey,
                        requestHash,
                        senderId,
                        recipientId,
                        normalizedAmount,
                        incentiveAmount,
                        createdAt
                );
                fraudDetectionService.savePredictionIfAbsent(fraudPrediction);
                logger.info("Transaction settled successfully: transactionId={}, senderId={}, recipientId={}, amount={}, incentive={}",
                        settled.getTransactionId(), senderId, recipientId, normalizedAmount, incentiveAmount);
                return settled;
            } catch (ObjectOptimisticLockingFailureException e) {
                logger.warn("Concurrent update conflict on transactionId={} (attempt {}/{})",
                        transactionId, attempt, MAX_OPTIMISTIC_LOCK_RETRIES);
                if (attempt == MAX_OPTIMISTIC_LOCK_RETRIES) {
                    String msg = "Concurrent update conflict could not be resolved after " + MAX_OPTIMISTIC_LOCK_RETRIES + " attempts.";
                    auditService.recordAttempt(transactionId, senderId, recipientId, normalizedAmount, TransactionStatus.FAILED, msg);
                    throw new ConcurrentTransactionException(msg, e);
                }
            } catch (DataIntegrityViolationException e) {
                // Final database-level guard for concurrent duplicate submissions
                if (idempotencyKey != null) {
                    Optional<TransactionRecord> concurrentByKey = databaseConduit.findByIdempotencyKey(idempotencyKey);
                    if (concurrentByKey.isPresent()) {
                        TransactionRecord existing = concurrentByKey.get();
                        if (requestHash.equals(existing.getRequestHash())) {
                            logger.warn("Concurrent duplicate resolved via DB constraint for idempotencyKey={}", idempotencyKey);
                            return existing;
                        }
                        throw new DuplicateTransactionException("Idempotency-Key '" + idempotencyKey + "' was already used with a different transaction payload.");
                    }
                }
                Optional<TransactionRecord> concurrentByTxId = databaseConduit.findByTransactionId(transactionId);
                if (concurrentByTxId.isPresent()) {
                    if (returnExistingOnDuplicateId) {
                        logger.warn("Concurrent duplicate Kafka event resolved via DB constraint for transactionId={}", transactionId);
                        return concurrentByTxId.get();
                    }
                    throw new DuplicateTransactionException("Duplicate transaction ID: " + transactionId);
                }
                auditService.recordAttempt(transactionId, senderId, recipientId, normalizedAmount, TransactionStatus.FAILED, "Database constraint violation during settlement.");
                throw e;
            } catch (AccountNotFoundException | InsufficientBalanceException | InvalidTransactionException e) {
                logger.warn("Transaction rejected during settlement transactionId={}: {}", transactionId, e.getMessage());
                auditService.recordAttempt(transactionId, senderId, recipientId, normalizedAmount, TransactionStatus.REJECTED, e.getMessage());
                throw e;
            } catch (RuntimeException e) {
                logger.error("Unexpected failure settling transactionId={}", transactionId, e);
                auditService.recordAttempt(transactionId, senderId, recipientId, normalizedAmount, TransactionStatus.FAILED, "Unexpected processing error.");
                throw e;
            }
        }

        throw new IllegalStateException("Unreachable settlement state for transactionId=" + transactionId);
    }

    private String computeRequestHash(long senderId, long recipientId, BigDecimal normalizedAmount) {
        String raw = senderId + ":" + recipientId + ":" + normalizedAmount.toPlainString();
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(raw.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm not available", e);
        }
    }
}
