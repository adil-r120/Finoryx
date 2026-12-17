package com.jpmc.midascore.reporting.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record TransactionExport(
        String transactionId,
        Long senderId,
        Long recipientId,
        BigDecimal transactionAmount,
        BigDecimal incentiveAmount,
        BigDecimal recipientCredit,
        String transactionStatus,
        Instant transactionTimestampUtc,
        LocalDate transactionDate,
        String transactionTime,
        int transactionHour,
        String dayName,
        int monthNumber,
        String monthName,
        int year,
        String yearMonth,
        boolean isWeekend,
        String amountCategory
) {
}
