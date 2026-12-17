package com.jpmc.midascore.reporting;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

import java.nio.file.Path;
import java.time.ZoneId;

@Configuration
public class ReportingConfig {

    private final boolean exportEnabled;
    private final String exportDirectory;
    private final String validationDirectory;
    private final ZoneId reportingZone;
    private final int lookbackDays;

    public ReportingConfig(
            @Value("${reporting.export.enabled:false}") boolean exportEnabled,
            @Value("${reporting.export.directory:../power-bi/data}") String exportDirectory,
            @Value("${reporting.export.validation-directory:../power-bi/validation}") String validationDirectory,
            @Value("${analytics.reporting-timezone:Asia/Kolkata}") String reportingTimezone,
            @Value("${reporting.export.lookback-days:90}") int lookbackDays) {
        this.exportEnabled = exportEnabled;
        this.exportDirectory = exportDirectory;
        this.validationDirectory = validationDirectory;
        this.reportingZone = ZoneId.of(reportingTimezone);
        this.lookbackDays = Math.max(1, lookbackDays);
    }

    public boolean isExportEnabled() {
        return exportEnabled;
    }

    public Path getExportDirectoryPath() {
        return Path.of(exportDirectory);
    }

    public Path getValidationDirectoryPath() {
        return Path.of(validationDirectory);
    }

    public ZoneId getReportingZone() {
        return reportingZone;
    }

    public int getLookbackDays() {
        return lookbackDays;
    }
}
