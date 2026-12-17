package com.jpmc.midascore.dto.analytics;

import java.math.BigDecimal;
import java.time.LocalDate;

public record FinancialOverviewResponse(
        LocalDate startDate,
        LocalDate endDate,
        String timezone,
        long totalAccounts,
        BigDecimal totalAccountBalance,
        BigDecimal totalTransactionValue,
        long totalTransactions,
        long successfulTransactions,
        long rejectedTransactions,
        long failedTransactions,
        long pendingTransactions,
        BigDecimal totalIncentives,
        BigDecimal averageTransactionValue,
        BigDecimal highestTransaction,
        BigDecimal lowestTransaction,
        BigDecimal successRate,
        BigDecimal rejectionRate,
        long suspiciousTransactions,
        long activeCustomers
) {
}
