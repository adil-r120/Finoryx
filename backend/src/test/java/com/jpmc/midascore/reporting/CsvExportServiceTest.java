package com.jpmc.midascore.reporting;

import com.jpmc.midascore.reporting.ReportingDataService.ReportingSnapshot;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CsvExportServiceTest {

    @Test
    void escapesCommasQuotesAndFormulasWithoutCorruptingNegativeNumbers() {
        assertThat(CsvExportService.csvText("hello, \"world\"")).isEqualTo("\"hello, \"\"world\"\"\"");
        assertThat(CsvExportService.csvText("=SUM(A1:A2)")).isEqualTo("'=SUM(A1:A2)");
        assertThat(CsvExportService.csvNum(new BigDecimal("-250.00"))).isEqualTo("-250.00");
        assertThat(CsvExportService.csvNum(null)).isEmpty();
    }

    @Test
    void preservesPreviousExportWhenValidationFails(@TempDir Path tempDir) throws Exception {
        Path dataDir = tempDir.resolve("data");
        Path valDir = tempDir.resolve("validation");
        Files.createDirectories(dataDir);
        Path existingCsv = dataDir.resolve("customers.csv");
        Files.writeString(existingCsv, "customer_id,customer_reference,current_balance,snapshot_date\n1,Customer-001,100.00,2026-12-17\n");

        ReportingSnapshot emptySnap = new ReportingSnapshot(
                Instant.now(), ZoneId.of("Asia/Kolkata"), LocalDate.now(), LocalDate.now(),
                List.of(), List.of(), List.of(), List.of(), List.of(), List.of(), List.of(),
                0, 0, 0, 0, 0);

        ReportingConfig config = new ReportingConfig(true, dataDir.toString(), valDir.toString(), "Asia/Kolkata", 90);
        ReportingDataService stubDataService = new ReportingDataService(null, null, null, null, config, Clock.systemUTC()) {
            @Override
            public ReportingSnapshot extractSnapshot() {
                return emptySnap;
            }
        };
        ReportingValidationService stubValidationService = new ReportingValidationService() {
            @Override
            public ValidationResult validate(ReportingSnapshot snapshot) {
                return new ValidationResult(
                        false, List.of("Blocking failure"), List.of(), "", "",
                        0, 0, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO,
                        BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO);
            }
        };

        CsvExportService exportService = new CsvExportService(stubDataService, stubValidationService, config);

        assertThatThrownBy(() -> exportService.exportAllTo(dataDir, valDir))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Blocking failure");

        // Previous file preserved intact
        assertThat(Files.readString(existingCsv)).contains("Customer-001");
    }
}
