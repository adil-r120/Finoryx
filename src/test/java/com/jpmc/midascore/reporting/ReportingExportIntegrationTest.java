package com.jpmc.midascore.reporting;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles({"analytics-demo", "test"})
class ReportingExportIntegrationTest {

    @Autowired
    private ReportingConfig reportingConfig;

    @Autowired
    private CsvExportService csvExportService;

    @Test
    void exportIsDisabledByDefaultAndExportsCleanReconciledDatasetsWhenInvoked(@TempDir Path tempDir) throws Exception {
        assertThat(reportingConfig.isExportEnabled()).isFalse();

        Path dataDir = tempDir.resolve("data");
        Path validationDir = tempDir.resolve("validation");

        CsvExportService.ExportResult first = csvExportService.exportAllTo(dataDir, validationDir);
        assertThat(first.success()).isTrue();
        assertThat(first.validation().passed()).isTrue();
        assertThat(first.datasets()).containsKeys(
                "customers.csv",
                "transactions.csv",
                "transaction_attempts.csv",
                "fraud_predictions.csv",
                "customer_summary.csv",
                "calendar.csv",
                "model_performance.csv"
        );

        // Repeatable export produces identical row counts without duplicates
        CsvExportService.ExportResult second = csvExportService.exportAllTo(dataDir, validationDir);
        assertThat(second.datasets().get("transactions.csv").rowCount())
                .isEqualTo(first.datasets().get("transactions.csv").rowCount());

        // Verify headers, no currency symbols, and no sensitive personal data
        List<String> customerLines = Files.readAllLines(dataDir.resolve("customers.csv"));
        assertThat(customerLines.get(0)).isEqualTo("customer_id,customer_reference,current_balance,snapshot_date");
        assertThat(customerLines.size()).isEqualTo(51); // 1 header + 50 demo accounts
        assertThat(String.join("\n", customerLines)).doesNotContain("₹", "@", "password", "Bearer");

        assertThat(Files.exists(validationDir.resolve("data_quality_report.md"))).isTrue();
        assertThat(Files.exists(validationDir.resolve("reconciliation_report.md"))).isTrue();
        assertThat(Files.exists(validationDir.resolve("export_summary.json"))).isTrue();
        assertThat(Files.readString(validationDir.resolve("reconciliation_report.md"))).contains("PASS");
    }
}
