package com.jpmc.midascore.dto.analytics;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record FinancialComparisonResponse(
        LocalDate currentStartDate,
        LocalDate currentEndDate,
        LocalDate previousStartDate,
        LocalDate previousEndDate,
        String timezone,
        List<MetricComparison> comparisons
) {
    public record MetricComparison(
            String metric,
            BigDecimal currentValue,
            BigDecimal previousValue,
            BigDecimal absoluteChange,
            BigDecimal percentageChange,
            BigDecimal percentagePointChange,
            String direction
    ) {
        public MetricComparison(
                String metric,
                BigDecimal currentValue,
                BigDecimal previousValue,
                BigDecimal absoluteChange,
                BigDecimal percentageChange,
                String direction) {
            this(metric, currentValue, previousValue, absoluteChange, percentageChange, null, direction);
        }
    }
}
