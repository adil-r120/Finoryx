package com.jpmc.midascore.service;

import com.jpmc.midascore.component.DatabaseConduit;
import com.jpmc.midascore.entity.UserRecord;
import com.jpmc.midascore.exception.AccountNotFoundException;
import com.jpmc.midascore.exception.InsufficientBalanceException;
import com.jpmc.midascore.exception.InvalidTransactionException;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Centralized validation rules shared across REST and Kafka transaction flows.
 */
@Service
public class TransactionValidationService {

    public static final BigDecimal MAX_TRANSACTION_AMOUNT = new BigDecimal("99999999999999999.99");

    private final DatabaseConduit databaseConduit;

    public TransactionValidationService(DatabaseConduit databaseConduit) {
        this.databaseConduit = databaseConduit;
    }

    public BigDecimal validateTransaction(Long senderId, Long recipientId, BigDecimal amount) {
        if (senderId == null || senderId <= 0) {
            throw new InvalidTransactionException("Sender account ID is invalid or missing.");
        }
        if (recipientId == null || recipientId <= 0) {
            throw new InvalidTransactionException("Recipient account ID is invalid or missing.");
        }
        if (senderId.equals(recipientId)) {
            throw new InvalidTransactionException("Sender and recipient cannot be the same.");
        }
        if (amount == null) {
            throw new InvalidTransactionException("Transaction amount is required.");
        }
        if (amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidTransactionException("Transaction amount must be greater than zero.");
        }
        if (amount.stripTrailingZeros().scale() > 2) {
            throw new InvalidTransactionException("Transaction amount cannot contain more than two decimal places.");
        }
        if (amount.compareTo(MAX_TRANSACTION_AMOUNT) > 0) {
            throw new InvalidTransactionException("Transaction amount exceeds the supported limit.");
        }
        return amount.setScale(2, RoundingMode.HALF_UP);
    }

    public void validateAccountsAndBalance(long senderId, long recipientId, BigDecimal normalizedAmount) {
        UserRecord senderAccount = databaseConduit.findById(senderId);
        if (senderAccount == null) {
            throw new AccountNotFoundException("Sender account not found.");
        }
        UserRecord recipientAccount = databaseConduit.findById(recipientId);
        if (recipientAccount == null) {
            throw new AccountNotFoundException("Recipient account not found.");
        }
        checkAvailableBalance(senderAccount, normalizedAmount);
    }

    public void checkAvailableBalance(UserRecord senderAccount, BigDecimal transactionAmount) {
        if (senderAccount.getBalance().compareTo(transactionAmount) < 0) {
            throw new InsufficientBalanceException("Insufficient account balance.");
        }
    }

    public void validateIncentiveAndRecipientLimit(
            UserRecord recipientAccount,
            BigDecimal transactionAmount,
            BigDecimal incentiveAmount) {
        if (incentiveAmount == null || incentiveAmount.compareTo(BigDecimal.ZERO) < 0) {
            throw new InvalidTransactionException("Incentive amount cannot be negative.");
        }
        BigDecimal projectedBalance = recipientAccount.getBalance().add(transactionAmount).add(incentiveAmount);
        if (projectedBalance.compareTo(MAX_TRANSACTION_AMOUNT) > 0) {
            throw new InvalidTransactionException("Recipient balance exceeds the supported limit.");
        }
    }
}
