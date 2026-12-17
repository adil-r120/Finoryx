package com.jpmc.midascore.reporting;

import com.jpmc.midascore.reporting.ReportingDataService.ReportingSnapshot;
import com.jpmc.midascore.reporting.ReportingValidationService.ValidationResult;
import com.jpmc.midascore.reporting.dto.CalendarExport;
import com.jpmc.midascore.reporting.dto.CustomerExport;
import com.jpmc.midascore.reporting.dto.CustomerSummaryExport;
import com.jpmc.midascore.reporting.dto.FraudPredictionExport;
import com.jpmc.midascore.reporting.dto.TransactionExport;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class ReportingValidationServiceTest {

    private final ReportingValidationService validationService = new ReportingValidationService();

    @Test
    void detectsInvalidRiskScoreNegativeIncentiveAndPrincipalMismatch() {
        LocalDate today = LocalDate.of(2026, 12, 17);
        ReportingSnapshot badSnapshot = new ReportingSnapshot(
                Instant.now(),
                ZoneId.of("Asia/Kolkata"),
                today,
                today,
                List.of(new CustomerExport(1L, "Customer-001", new BigDecimal("100.00"), today)),
                List.of(new TransactionExport(
                        "tx-1", 1L, 999L, new BigDecimal("100.00"), new BigDecimal("-1.00"),
                        new BigDecimal("99.00"), "SUCCESS", Instant.now(), today, "12:00:00",
                        12, "Thursday", 12, "December", 2026, "2026-12", false, "SMALL")),
                List.of(),
                List.of(new FraudPredictionExport(
                        1L, "tx-1", "COMPLETED", new BigDecimal("1.5000"), "HIGH",
                        true, "1.1.0", "ML_SERVICE", Instant.now(), today, "2026-12")),
                List.of(new CustomerSummaryExport(
                        1L, today, today, new BigDecimal("100.00"),
                        new BigDecimal("100.00"), BigDecimal.ZERO, BigDecimal.ZERO, new BigDecimal("-100.00"),
                        1, 1, 0, new BigDecimal("100.00"), null, new BigDecimal("100.00"),
                        null, today, 1, "LOW_ACTIVITY", 1, 1, new BigDecimal("100.00"))),
                List.of(new CalendarExport(
                        20261217, today, 17, "Thursday", 4, 51, 12, "December",
                        "Q4", 2026, "2026-12", 202612, false, "FY 2026-27", "Q3")),
                List.of(),
                1, 1, 0, 1, 0);

        ValidationResult result = validationService.validate(badSnapshot);
        assertThat(result.passed()).isFalse();
        assertThat(result.blockingErrors()).anyMatch(e -> e.contains("Invalid sender/recipient"));
        assertThat(result.blockingErrors()).anyMatch(e -> e.contains("Negative settled incentive"));
        assertThat(result.blockingErrors()).anyMatch(e -> e.contains("Invalid risk_score"));
        assertThat(result.blockingErrors()).anyMatch(e -> e.contains("Principal reconciliation mismatch"));
    }
}
