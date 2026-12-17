package com.jpmc.midascore.dto.analytics;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record CustomerProfileResponse(
        Long customerId,
        String customerName,
        LocalDate startDate,
        LocalDate endDate,
        String timezone,
        BigDecimal currentBalance,
        Instant lastSuccessfulTransactionAt,
        Instant mostRecentActivityAt,
        BigDecimal totalIncoming,
        BigDecimal totalOutgoing,
        BigDecimal totalIncentives,
        BigDecimal netFlow,
        long transactionCount,
        long sentTransactionCount,
        long receivedTransactionCount,
        BigDecimal averageOutgoingAmount,
        BigDecimal largestOutgoingTransaction,
        BigDecimal largestIncomingTransaction,
        long activeDays,
        BigDecimal averageDailyOutgoingAmount,
        Integer mostActiveHourUtc,
        Long daysSinceLastTransaction,
        String customerSegment,
        long completedPredictions,
        long suspiciousTransactions,
        long highRiskTransactions,
        Double averageRiskScore,
        String latestPredictionStatus,
        BigDecimal predictionCoverage
) {
}
