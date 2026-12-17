package com.jpmc.midascore.dto.analytics;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CustomerInsightsResponse(
        LocalDate startDate,
        LocalDate endDate,
        String timezone,
        long totalCustomers,
        long activeCustomers,
        long inactiveCustomers,
        long insufficientDataCustomers,
        long highActivityCustomers,
        long moderateActivityCustomers,
        long lowActivityCustomers,
        BigDecimal customerActivityPercentage,
        BigDecimal averageCustomerBalance,
        BigDecimal averageOutgoingTransactionAmount,
        BigDecimal averageIncomingTransactionAmount,
        BigDecimal totalOutgoingPrincipalValue,
        BigDecimal top5CustomersOutgoingValue,
        BigDecimal top5ConcentrationPercentage,
        BigDecimal top10CustomersOutgoingValue,
        BigDecimal top10ConcentrationPercentage
) {
}
