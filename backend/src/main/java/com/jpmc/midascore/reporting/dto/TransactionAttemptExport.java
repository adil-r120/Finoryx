package com.jpmc.midascore.reporting.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record TransactionAttemptExport(
        String attemptId,
        String transactionId,
        Long senderId,
        Long recipientId,
        BigDecimal attemptedAmount,
        String status,
        String reasonCategory,
        Instant attemptTimestampUtc,
        LocalDate attemptDate,
        int attemptHour,
        String yearMonth
) {
}
