package com.jpmc.midascore.reporting.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CustomerSummaryExport(
        Long customerId,
        LocalDate reportingStartDate,
        LocalDate reportingEndDate,
        BigDecimal currentBalance,
        BigDecimal totalMoneySent,
        BigDecimal totalMoneyReceived,
        BigDecimal totalIncentives,
        BigDecimal netCashFlow,
        long totalTransactions,
        long outgoingTransactions,
        long incomingTransactions,
        BigDecimal averageSentAmount,
        BigDecimal averageReceivedAmount,
        BigDecimal largestSentAmount,
        BigDecimal largestReceivedAmount,
        LocalDate lastTransactionDate,
        long activeDays,
        String customerSegment,
        long completedPredictions,
        long suspiciousTransactions,
        BigDecimal predictionCoveragePercentage
) {
}
