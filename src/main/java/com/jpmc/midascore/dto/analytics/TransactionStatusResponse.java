package com.jpmc.midascore.dto.analytics;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record TransactionStatusResponse(
        LocalDate startDate,
        LocalDate endDate,
        String timezone,
        long totalAttempts,
        long successfulTransactions,
        long rejectedTransactions,
        long failedTransactions,
        long pendingTransactions,
        BigDecimal successPercentage,
        BigDecimal rejectionPercentage,
        BigDecimal failurePercentage,
        List<RejectionCategory> rejectionReasons
) {
    public record RejectionCategory(
            String category,
            long count,
            BigDecimal percentage
    ) {
    }
}
