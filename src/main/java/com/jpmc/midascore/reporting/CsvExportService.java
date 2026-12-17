package com.jpmc.midascore.reporting;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.jpmc.midascore.reporting.ReportingDataService.ReportingSnapshot;
import com.jpmc.midascore.reporting.ReportingValidationService.ValidationResult;
import com.jpmc.midascore.reporting.dto.CalendarExport;
import com.jpmc.midascore.reporting.dto.CustomerExport;
import com.jpmc.midascore.reporting.dto.CustomerSummaryExport;
import com.jpmc.midascore.reporting.dto.FraudPredictionExport;
import com.jpmc.midascore.reporting.dto.ModelPerformanceExport;
import com.jpmc.midascore.reporting.dto.TransactionAttemptExport;
import com.jpmc.midascore.reporting.dto.TransactionExport;
import org.springframework.stereotype.Service;

import java.io.BufferedWriter;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class CsvExportService {

    public record DatasetMetadata(
            String fileName,
            int rowCount,
            int columnCount,
            long fileSizeBytes,
            String sha256
    ) {
    }

    public record ExportResult(
            boolean success,
            ValidationResult validation,
            Map<String, DatasetMetadata> datasets,
            long durationMs
    ) {
    }

    private final ReportingDataService reportingDataService;
    private final ReportingValidationService reportingValidationService;
    private final ReportingConfig reportingConfig;
    private final ObjectMapper objectMapper;

    public CsvExportService(
            ReportingDataService reportingDataService,
            ReportingValidationService reportingValidationService,
            ReportingConfig reportingConfig) {
        this.reportingDataService = reportingDataService;
        this.reportingValidationService = reportingValidationService;
        this.reportingConfig = reportingConfig;
        this.objectMapper = new ObjectMapper().enable(SerializationFeature.INDENT_OUTPUT);
    }

    public ExportResult exportAll() throws IOException {
        return exportAllTo(
                reportingConfig.getExportDirectoryPath(),
                reportingConfig.getValidationDirectoryPath());
    }

    public ExportResult exportAllTo(Path dataDir, Path validationDir) throws IOException {
        Instant startedAt = Instant.now();
        ReportingSnapshot snapshot = reportingDataService.extractSnapshot();
        ValidationResult validation = reportingValidationService.validate(snapshot);

        if (!validation.passed()) {
            throw new IllegalStateException("Reporting validation failed: "
                    + String.join("; ", validation.blockingErrors()));
        }

        Path stagingDir = Files.createTempDirectory("midascore-powerbi-stage-");
        try {
            Map<String, DatasetMetadata> metadata = new LinkedHashMap<>();
            metadata.put("customers.csv", writeCustomers(stagingDir.resolve("customers.csv"), snapshot.customers()));
            metadata.put("transactions.csv", writeTransactions(stagingDir.resolve("transactions.csv"), snapshot.transactions()));
            metadata.put("transaction_attempts.csv", writeAttempts(stagingDir.resolve("transaction_attempts.csv"), snapshot.transactionAttempts()));
            metadata.put("fraud_predictions.csv", writePredictions(stagingDir.resolve("fraud_predictions.csv"), snapshot.fraudPredictions()));
            metadata.put("customer_summary.csv", writeCustomerSummaries(stagingDir.resolve("customer_summary.csv"), snapshot.customerSummaries()));
            metadata.put("calendar.csv", writeCalendar(stagingDir.resolve("calendar.csv"), snapshot.calendar()));
            metadata.put("model_performance.csv", writeModelPerformance(stagingDir.resolve("model_performance.csv"), snapshot.modelPerformance()));

            Files.createDirectories(dataDir);
            for (String fileName : metadata.keySet()) {
                Files.copy(
                        stagingDir.resolve(fileName),
                        dataDir.resolve(fileName),
                        StandardCopyOption.REPLACE_EXISTING);
            }

            long durationMs = Duration.between(startedAt, Instant.now()).toMillis();

            Files.createDirectories(validationDir);
            Files.writeString(validationDir.resolve("data_quality_report.md"),
                    validation.dataQualityMarkdown(), StandardCharsets.UTF_8);
            Files.writeString(validationDir.resolve("reconciliation_report.md"),
                    validation.reconciliationMarkdown(), StandardCharsets.UTF_8);

            Map<String, Object> summaryJson = new LinkedHashMap<>();
            summaryJson.put("exportTimestampUtc", snapshot.exportedAtUtc().toString());
            summaryJson.put("reportingTimezone", snapshot.reportingZone().getId());
            summaryJson.put("reportingStartDate", snapshot.reportingStartDate().toString());
            summaryJson.put("reportingEndDate", snapshot.reportingEndDate().toString());
            summaryJson.put("dataSource", "H2 in-memory database (analytics-demo)");
            summaryJson.put("syntheticData", true);
            summaryJson.put("dataQualityStatus", "PASS");
            summaryJson.put("reconciliationStatus", "PASS");
            summaryJson.put("exportDurationMs", durationMs);
            summaryJson.put("datasets", metadata);

            Files.writeString(validationDir.resolve("export_summary.json"),
                    objectMapper.writeValueAsString(summaryJson), StandardCharsets.UTF_8);

            return new ExportResult(true, validation, metadata, durationMs);
        } finally {
            deleteRecursively(stagingDir);
        }
    }

    private DatasetMetadata writeCustomers(Path file, List<CustomerExport> rows) throws IOException {
        String[] headers = {"customer_id", "customer_reference", "current_balance", "snapshot_date"};
        try (BufferedWriter w = Files.newBufferedWriter(file, StandardCharsets.UTF_8)) {
            writeRow(w, headers);
            for (CustomerExport r : rows) {
                writeRow(w,
                        csvNum(r.customerId()),
                        csvText(r.customerReference()),
                        csvNum(r.currentBalance()),
                        csvText(r.snapshotDate().toString()));
            }
        }
        return buildMetadata(file, rows.size(), headers.length);
    }

    private DatasetMetadata writeTransactions(Path file, List<TransactionExport> rows) throws IOException {
        String[] headers = {
                "transaction_id", "sender_id", "recipient_id", "transaction_amount", "incentive_amount",
                "recipient_credit", "transaction_status", "transaction_timestamp_utc", "transaction_date",
                "transaction_time", "transaction_hour", "day_name", "month_number", "month_name",
                "year", "year_month", "is_weekend", "amount_category"
        };
        try (BufferedWriter w = Files.newBufferedWriter(file, StandardCharsets.UTF_8)) {
            writeRow(w, headers);
            for (TransactionExport r : rows) {
                writeRow(w,
                        csvText(r.transactionId()),
                        csvNum(r.senderId()),
                        csvNum(r.recipientId()),
                        csvNum(r.transactionAmount()),
                        csvNum(r.incentiveAmount()),
                        csvNum(r.recipientCredit()),
                        csvText(r.transactionStatus()),
                        csvText(r.transactionTimestampUtc().toString()),
                        csvText(r.transactionDate().toString()),
                        csvText(r.transactionTime()),
                        csvNum(r.transactionHour()),
                        csvText(r.dayName()),
                        csvNum(r.monthNumber()),
                        csvText(r.monthName()),
                        csvNum(r.year()),
                        csvText(r.yearMonth()),
                        csvBool(r.isWeekend()),
                        csvText(r.amountCategory()));
            }
        }
        return buildMetadata(file, rows.size(), headers.length);
    }

    private DatasetMetadata writeAttempts(Path file, List<TransactionAttemptExport> rows) throws IOException {
        String[] headers = {
                "attempt_id", "transaction_id", "sender_id", "recipient_id", "attempted_amount",
                "status", "reason_category", "attempt_timestamp_utc", "attempt_date",
                "attempt_hour", "year_month"
        };
        try (BufferedWriter w = Files.newBufferedWriter(file, StandardCharsets.UTF_8)) {
            writeRow(w, headers);
            for (TransactionAttemptExport r : rows) {
                writeRow(w,
                        csvText(r.attemptId()),
                        csvText(r.transactionId()),
                        csvNum(r.senderId()),
                        csvNum(r.recipientId()),
                        csvNum(r.attemptedAmount()),
                        csvText(r.status()),
                        csvText(r.reasonCategory()),
                        csvText(r.attemptTimestampUtc().toString()),
                        csvText(r.attemptDate().toString()),
                        csvNum(r.attemptHour()),
                        csvText(r.yearMonth()));
            }
        }
        return buildMetadata(file, rows.size(), headers.length);
    }

    private DatasetMetadata writePredictions(Path file, List<FraudPredictionExport> rows) throws IOException {
        String[] headers = {
                "prediction_id", "transaction_id", "prediction_status", "risk_score", "risk_level",
                "is_suspicious", "model_version", "prediction_source", "prediction_timestamp_utc",
                "prediction_date", "year_month"
        };
        try (BufferedWriter w = Files.newBufferedWriter(file, StandardCharsets.UTF_8)) {
            writeRow(w, headers);
            for (FraudPredictionExport r : rows) {
                writeRow(w,
                        csvNum(r.predictionId()),
                        csvText(r.transactionId()),
                        csvText(r.predictionStatus()),
                        csvNum(r.riskScore()),
                        csvText(r.riskLevel()),
                        csvBool(r.isSuspicious()),
                        csvText(r.modelVersion()),
                        csvText(r.predictionSource()),
                        csvText(r.predictionTimestampUtc().toString()),
                        csvText(r.predictionDate().toString()),
                        csvText(r.yearMonth()));
            }
        }
        return buildMetadata(file, rows.size(), headers.length);
    }

    private DatasetMetadata writeCustomerSummaries(Path file, List<CustomerSummaryExport> rows) throws IOException {
        String[] headers = {
                "customer_id", "reporting_start_date", "reporting_end_date", "current_balance",
                "total_money_sent", "total_money_received", "total_incentives", "net_cash_flow",
                "total_transactions", "outgoing_transactions", "incoming_transactions",
                "average_sent_amount", "average_received_amount", "largest_sent_amount",
                "largest_received_amount", "last_transaction_date", "active_days",
                "customer_segment", "completed_predictions", "suspicious_transactions",
                "prediction_coverage_percentage"
        };
        try (BufferedWriter w = Files.newBufferedWriter(file, StandardCharsets.UTF_8)) {
            writeRow(w, headers);
            for (CustomerSummaryExport r : rows) {
                writeRow(w,
                        csvNum(r.customerId()),
                        csvText(r.reportingStartDate().toString()),
                        csvText(r.reportingEndDate().toString()),
                        csvNum(r.currentBalance()),
                        csvNum(r.totalMoneySent()),
                        csvNum(r.totalMoneyReceived()),
                        csvNum(r.totalIncentives()),
                        csvNum(r.netCashFlow()),
                        csvNum(r.totalTransactions()),
                        csvNum(r.outgoingTransactions()),
                        csvNum(r.incomingTransactions()),
                        csvNum(r.averageSentAmount()),
                        csvNum(r.averageReceivedAmount()),
                        csvNum(r.largestSentAmount()),
                        csvNum(r.largestReceivedAmount()),
                        csvText(r.lastTransactionDate() != null ? r.lastTransactionDate().toString() : null),
                        csvNum(r.activeDays()),
                        csvText(r.customerSegment()),
                        csvNum(r.completedPredictions()),
                        csvNum(r.suspiciousTransactions()),
                        csvNum(r.predictionCoveragePercentage()));
            }
        }
        return buildMetadata(file, rows.size(), headers.length);
    }

    private DatasetMetadata writeCalendar(Path file, List<CalendarExport> rows) throws IOException {
        String[] headers = {
                "date_key", "date", "day", "day_name", "day_of_week", "week_number",
                "month_number", "month_name", "quarter", "year", "year_month",
                "year_month_sort", "is_weekend", "financial_year", "financial_quarter"
        };
        try (BufferedWriter w = Files.newBufferedWriter(file, StandardCharsets.UTF_8)) {
            writeRow(w, headers);
            for (CalendarExport r : rows) {
                writeRow(w,
                        csvNum(r.dateKey()),
                        csvText(r.date().toString()),
                        csvNum(r.day()),
                        csvText(r.dayName()),
                        csvNum(r.dayOfWeek()),
                        csvNum(r.weekNumber()),
                        csvNum(r.monthNumber()),
                        csvText(r.monthName()),
                        csvText(r.quarter()),
                        csvNum(r.year()),
                        csvText(r.yearMonth()),
                        csvNum(r.yearMonthSort()),
                        csvBool(r.isWeekend()),
                        csvText(r.financialYear()),
                        csvText(r.financialQuarter()));
            }
        }
        return buildMetadata(file, rows.size(), headers.length);
    }

    private DatasetMetadata writeModelPerformance(Path file, List<ModelPerformanceExport> rows) throws IOException {
        String[] headers = {
                "model_version", "model_algorithm", "dataset_name", "evaluation_split",
                "transaction_category", "decision_threshold", "total_records", "actual_fraud_count",
                "true_positive", "true_negative", "false_positive", "false_negative",
                "accuracy", "precision", "recall", "f1_score", "roc_auc", "average_precision"
        };
        try (BufferedWriter w = Files.newBufferedWriter(file, StandardCharsets.UTF_8)) {
            writeRow(w, headers);
            for (ModelPerformanceExport r : rows) {
                writeRow(w,
                        csvText(r.modelVersion()),
                        csvText(r.modelAlgorithm()),
                        csvText(r.datasetName()),
                        csvText(r.evaluationSplit()),
                        csvText(r.transactionCategory()),
                        csvNum(r.decisionThreshold()),
                        csvNum(r.totalRecords()),
                        csvNum(r.actualFraudCount()),
                        csvNum(r.truePositive()),
                        csvNum(r.trueNegative()),
                        csvNum(r.falsePositive()),
                        csvNum(r.falseNegative()),
                        csvNum(r.accuracy()),
                        csvNum(r.precision()),
                        csvNum(r.recall()),
                        csvNum(r.f1Score()),
                        csvNum(r.rocAuc()),
                        csvNum(r.averagePrecision()));
            }
        }
        return buildMetadata(file, rows.size(), headers.length);
    }

    public static String csvText(String raw) {
        if (raw == null) {
            return "";
        }
        String trimmed = raw.trim();
        if (trimmed.isEmpty()) {
            return "";
        }
        char first = trimmed.charAt(0);
        String safe = (first == '=' || first == '+' || first == '-' || first == '@'
                || first == '\t' || first == '\r')
                ? "'" + trimmed
                : trimmed;
        boolean needsQuotes = safe.contains(",") || safe.contains("\"")
                || safe.contains("\n") || safe.contains("\r");
        if (needsQuotes) {
            return "\"" + safe.replace("\"", "\"\"") + "\"";
        }
        return safe;
    }

    public static String csvNum(Number num) {
        if (num == null) {
            return "";
        }
        if (num instanceof BigDecimal bd) {
            return bd.toPlainString();
        }
        return num.toString();
    }

    public static String csvBool(boolean value) {
        return value ? "true" : "false";
    }

    private static void writeRow(BufferedWriter writer, String... cells) throws IOException {
        writer.write(String.join(",", cells));
        writer.write("\n");
    }

    private static DatasetMetadata buildMetadata(Path file, int rowCount, int columnCount) throws IOException {
        byte[] bytes = Files.readAllBytes(file);
        String sha = sha256Hex(bytes);
        return new DatasetMetadata(file.getFileName().toString(), rowCount, columnCount, bytes.length, sha);
    }

    private static String sha256Hex(byte[] bytes) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(md.digest(bytes));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    private static void deleteRecursively(Path dir) {
        try (var walk = Files.walk(dir)) {
            walk.sorted((a, b) -> b.compareTo(a)).forEach(p -> {
                try {
                    Files.deleteIfExists(p);
                } catch (IOException ignored) {
                }
            });
        } catch (IOException ignored) {
        }
    }
}
