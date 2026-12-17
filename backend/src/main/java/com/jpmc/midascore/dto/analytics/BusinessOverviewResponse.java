package com.jpmc.midascore.dto.analytics;

import java.math.BigDecimal;
import java.time.LocalDate;

public record BusinessOverviewResponse(
        LocalDate startDate,
        LocalDate endDate,
        String timezone,
        long calendarDays,
        long totalRegisteredAccounts,
        long eligibleCustomers,
        long activeCustomers,
        long inactiveCustomers,
        long insufficientDataCustomers,
        long totalAttempts,
        long successfulTransactions,
        long rejectedTransactions,
        long failedTransactions,
        long pendingTransactions,
        BigDecimal totalSettledValue,
        BigDecimal totalIncentives,
        BigDecimal averageTransactionValue,
        BigDecimal highestTransactionValue,
        BigDecimal lowestTransactionValue,
        BigDecimal averageDailyTransactionValue,
        BigDecimal averageDailyTransactionCount,
        BigDecimal transactionSuccessRate,
        BigDecimal transactionRejectionRate,
        BigDecimal transactionFailureRate,
        BigDecimal customerActivityRate,
        BigDecimal averageTransactionsPerActiveCustomer,
        BigDecimal incentiveToTransactionValueRatio,
        long suspiciousTransactions
) {
}
