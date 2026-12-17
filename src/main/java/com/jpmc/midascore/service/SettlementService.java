package com.jpmc.midascore.service;

import com.jpmc.midascore.component.DatabaseConduit;
import com.jpmc.midascore.entity.TransactionRecord;
import com.jpmc.midascore.entity.TransactionStatus;
import com.jpmc.midascore.entity.UserRecord;
import com.jpmc.midascore.exception.AccountNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;

/**
 * Dedicated Spring-managed bean for atomic database settlement.
 * Invoked externally from TransactionService so Spring AOP @Transactional proxy is always active.
 */
@Service
public class SettlementService {
    private static final Logger logger = LoggerFactory.getLogger(SettlementService.class);

    private final DatabaseConduit databaseConduit;
    private final TransactionValidationService validationService;

    public SettlementService(DatabaseConduit databaseConduit, TransactionValidationService validationService) {
        this.databaseConduit = databaseConduit;
        this.validationService = validationService;
    }

    @Transactional
    public TransactionRecord settleTransaction(
            String transactionId,
            String idempotencyKey,
            String requestHash,
            long senderId,
            long recipientId,
            BigDecimal transactionAmount,
            BigDecimal incentiveAmount,
            Instant createdAt) {
        UserRecord senderAccount = databaseConduit.findById(senderId);
        if (senderAccount == null) {
            throw new AccountNotFoundException("Sender account not found.");
        }

        UserRecord recipientAccount = databaseConduit.findById(recipientId);
        if (recipientAccount == null) {
            throw new AccountNotFoundException("Recipient account not found.");
        }

        BigDecimal normalizedAmount = transactionAmount.setScale(2, RoundingMode.HALF_UP);
        BigDecimal normalizedIncentive = incentiveAmount.setScale(2, RoundingMode.HALF_UP);

        // Revalidate solvency and overflow inside the transaction using fresh database state
        validationService.checkAvailableBalance(senderAccount, normalizedAmount);
        validationService.validateIncentiveAndRecipientLimit(recipientAccount, normalizedAmount, normalizedIncentive);

        senderAccount.setBalance(senderAccount.getBalance().subtract(normalizedAmount));
        recipientAccount.setBalance(recipientAccount.getBalance().add(normalizedAmount).add(normalizedIncentive));

        databaseConduit.save(senderAccount);
        databaseConduit.save(recipientAccount);

        TransactionRecord transactionRecord = new TransactionRecord(
                transactionId,
                idempotencyKey,
                requestHash,
                senderAccount,
                recipientAccount,
                normalizedAmount,
                normalizedIncentive,
                TransactionStatus.SUCCESS,
                createdAt,
                Instant.now(),
                null
        );

        TransactionRecord savedRecord = databaseConduit.save(transactionRecord);
        logger.debug("Prepared atomic settlement for transactionId={}", transactionId);
        return savedRecord;
    }
}
