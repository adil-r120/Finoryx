package com.jpmc.midascore.reporting;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Runs Power BI CSV export only when both the 'analytics-demo' profile
 * and 'reporting.export.enabled=true' are explicitly active.
 */
@Component
@Profile("analytics-demo")
@Order(Ordered.LOWEST_PRECEDENCE)
public class ReportingExportRunner implements CommandLineRunner {

    private static final Logger logger = LoggerFactory.getLogger(ReportingExportRunner.class);

    private final ReportingConfig reportingConfig;
    private final CsvExportService csvExportService;

    public ReportingExportRunner(ReportingConfig reportingConfig, CsvExportService csvExportService) {
        this.reportingConfig = reportingConfig;
        this.csvExportService = csvExportService;
    }

    @Override
    public void run(String... args) throws Exception {
        if (!reportingConfig.isExportEnabled()) {
            logger.debug("Power BI reporting export is disabled (reporting.export.enabled=false).");
            return;
        }
        CsvExportService.ExportResult result = csvExportService.exportAll();
        logger.info("Power BI reporting export completed cleanly in {} ms ({} datasets).",
                result.durationMs(), result.datasets().size());
    }
}
