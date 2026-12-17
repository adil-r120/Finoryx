package com.jpmc.midascore.service;

import com.jpmc.midascore.component.DatabaseConduit;
import com.jpmc.midascore.entity.UserRecord;
import com.jpmc.midascore.exception.AccountNotFoundException;
import com.jpmc.midascore.exception.InsufficientBalanceException;
import com.jpmc.midascore.exception.InvalidTransactionException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class TransactionValidationServiceTest {

    private Map<Long, UserRecord> users;
    private TransactionValidationService validationService;

    @BeforeEach
    void setUp() {
        users = new HashMap<>();
        DatabaseConduit stubConduit = new DatabaseConduit(null, null, null) {
            @Override
            public UserRecord findById(long id) {
                return users.get(id);
            }
        };
        validationService = new TransactionValidationService(stubConduit);
    }

    @Test
    void validateTransaction_validAmount_normalizesToTwoDecimals() {
        BigDecimal normalized = validationService.validateTransaction(1L, 2L, new BigDecimal("25.5"));
        assertEquals(new BigDecimal("25.50"), normalized);
    }

    @Test
    void validateTransaction_maxSupportedAmount_succeeds() {
        BigDecimal normalized = validationService.validateTransaction(
                1L, 2L, TransactionValidationService.MAX_TRANSACTION_AMOUNT);
        assertEquals(TransactionValidationService.MAX_TRANSACTION_AMOUNT, normalized);
    }

    @Test
    void validateTransaction_missingSenderOrRecipient_throwsInvalidTransaction() {
        assertThrows(InvalidTransactionException.class,
                () -> validationService.validateTransaction(null, 2L, new BigDecimal("10.00")));
        assertThrows(InvalidTransactionException.class,
                () -> validationService.validateTransaction(1L, null, new BigDecimal("10.00")));
        assertThrows(InvalidTransactionException.class,
                () -> validationService.validateTransaction(0L, 2L, new BigDecimal("10.00")));
    }

    @Test
    void validateTransaction_selfTransfer_throwsInvalidTransaction() {
        InvalidTransactionException ex = assertThrows(InvalidTransactionException.class,
                () -> validationService.validateTransaction(1L, 1L, new BigDecimal("10.00")));
        assertEquals("Sender and recipient cannot be the same.", ex.getMessage());
    }

    @Test
    void validateTransaction_zeroOrNegativeOrNullAmount_throwsInvalidTransaction() {
        assertThrows(InvalidTransactionException.class,
                () -> validationService.validateTransaction(1L, 2L, null));
        assertThrows(InvalidTransactionException.class,
                () -> validationService.validateTransaction(1L, 2L, BigDecimal.ZERO));
        assertThrows(InvalidTransactionException.class,
                () -> validationService.validateTransaction(1L, 2L, new BigDecimal("-5.00")));
    }

    @Test
    void validateTransaction_moreThanTwoDecimalPlaces_throwsInvalidTransaction() {
        InvalidTransactionException ex = assertThrows(InvalidTransactionException.class,
                () -> validationService.validateTransaction(1L, 2L, new BigDecimal("10.123")));
        assertEquals("Transaction amount cannot contain more than two decimal places.", ex.getMessage());
    }

    @Test
    void validateTransaction_exceedsMaxLimit_throwsInvalidTransaction() {
        BigDecimal overLimit = TransactionValidationService.MAX_TRANSACTION_AMOUNT.add(new BigDecimal("0.01"));
        assertThrows(InvalidTransactionException.class,
                () -> validationService.validateTransaction(1L, 2L, overLimit));
    }

    @Test
    void validateAccountsAndBalance_unknownSenderOrRecipient_throwsAccountNotFound() {
        assertThrows(AccountNotFoundException.class,
                () -> validationService.validateAccountsAndBalance(1L, 2L, new BigDecimal("10.00")));

        users.put(1L, new UserRecord("alice", new BigDecimal("100.00")));
        assertThrows(AccountNotFoundException.class,
                () -> validationService.validateAccountsAndBalance(1L, 2L, new BigDecimal("10.00")));
    }

    @Test
    void validateAccountsAndBalance_insufficientBalance_throwsInsufficientBalance() {
        users.put(1L, new UserRecord("alice", new BigDecimal("50.00")));
        users.put(2L, new UserRecord("bob", new BigDecimal("10.00")));

        assertThrows(InsufficientBalanceException.class,
                () -> validationService.validateAccountsAndBalance(1L, 2L, new BigDecimal("50.01")));
    }

    @Test
    void validateIncentiveAndRecipientLimit_overflow_throwsInvalidTransaction() {
        UserRecord recipient = new UserRecord("bob", TransactionValidationService.MAX_TRANSACTION_AMOUNT);
        assertThrows(InvalidTransactionException.class,
                () -> validationService.validateIncentiveAndRecipientLimit(
                        recipient, new BigDecimal("1.00"), BigDecimal.ZERO));
    }
}
