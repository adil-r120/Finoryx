package com.jpmc.midascore.dto.analytics;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record TransactionPatternsResponse(
        LocalDate startDate,
        LocalDate endDate,
        String timezone,
        Integer peakHour,
        List<HourlyPattern> hourlyDistribution,
        List<DayOfWeekPattern> dayOfWeekDistribution,
        WeekdayWeekendSummary weekdayVsWeekend,
        List<AmountCategoryDistribution> amountDistribution,
        FailureAnalysisSummary failureAnalysis
) {
    public record HourlyPattern(
            int hour,
            long transactionCount,
            BigDecimal totalSettledAmount,
            BigDecimal averageTransactionAmount
    ) {
    }

    public record DayOfWeekPattern(
            String dayOfWeek,
            int dayNumber,
            long transactionCount,
            BigDecimal totalAmount,
            BigDecimal averageAmount,
            BigDecimal successRate
    ) {
    }

    public record WeekdayWeekendSummary(
            long weekdayTransactionCount,
            long weekendTransactionCount,
            BigDecimal weekdayTransactionValue,
            BigDecimal weekendTransactionValue,
            BigDecimal weekdayValuePercentage,
            BigDecimal weekendValuePercentage
    ) {
    }

    public record AmountCategoryDistribution(
            String category,
            long transactionCount,
            BigDecimal totalAmount,
            BigDecimal percentageOfTransactions,
            BigDecimal percentageOfTotalValue
    ) {
    }

    public record FailureAnalysisSummary(
            long totalRejectedAndFailedAttempts,
            String mostFrequentRejectionReason,
            String mostFrequentSystemFailureCategory,
            List<FailureCategoryItem> categories
    ) {
    }

    public record FailureCategoryItem(
            String category,
            String outcomeType,
            long attemptCount,
            BigDecimal percentageContribution
    ) {
    }
}
