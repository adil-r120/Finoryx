package com.jpmc.midascore.reporting;

import com.jpmc.midascore.entity.FraudPrediction;
import com.jpmc.midascore.entity.FraudPredictionStatus;
import com.jpmc.midascore.entity.TransactionAuditRecord;
import com.jpmc.midascore.entity.TransactionRecord;
import com.jpmc.midascore.entity.TransactionStatus;
import com.jpmc.midascore.entity.UserRecord;
import com.jpmc.midascore.reporting.dto.CalendarExport;
import com.jpmc.midascore.reporting.dto.CustomerExport;
import com.jpmc.midascore.reporting.dto.CustomerSummaryExport;
import com.jpmc.midascore.reporting.dto.FraudPredictionExport;
import com.jpmc.midascore.reporting.dto.ModelPerformanceExport;
import com.jpmc.midascore.reporting.dto.TransactionAttemptExport;
import com.jpmc.midascore.reporting.dto.TransactionExport;
import com.jpmc.midascore.repository.FraudPredictionRepository;
import com.jpmc.midascore.repository.TransactionAuditRepository;
import com.jpmc.midascore.repository.TransactionRepository;
import com.jpmc.midascore.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.TextStyle;
import java.time.temporal.WeekFields;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
public class ReportingDataService {

    private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("HH:mm:ss");
    private static final DateTimeFormatter YEAR_MONTH_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM");

    public record ReportingSnapshot(
            Instant exportedAtUtc,
            ZoneId reportingZone,
            LocalDate reportingStartDate,
            LocalDate reportingEndDate,
            List<CustomerExport> customers,
            List<TransactionExport> transactions,
            List<TransactionAttemptExport> transactionAttempts,
            List<FraudPredictionExport> fraudPredictions,
            List<CustomerSummaryExport> customerSummaries,
            List<CalendarExport> calendar,
            List<ModelPerformanceExport> modelPerformance,
            long rawCustomerCount,
            long rawTransactionCount,
            long rawAuditCount,
            long rawPredictionCount,
            int duplicateTransactionCount
    ) {
    }

    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;
    private final TransactionAuditRepository transactionAuditRepository;
    private final FraudPredictionRepository fraudPredictionRepository;
    private final ReportingConfig reportingConfig;
    private final Clock clock;

    public ReportingDataService(
            UserRepository userRepository,
            TransactionRepository transactionRepository,
            TransactionAuditRepository transactionAuditRepository,
            FraudPredictionRepository fraudPredictionRepository,
            ReportingConfig reportingConfig,
            Clock clock) {
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
        this.transactionAuditRepository = transactionAuditRepository;
        this.fraudPredictionRepository = fraudPredictionRepository;
        this.reportingConfig = reportingConfig;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public ReportingSnapshot extractSnapshot() {
        Instant nowUtc = Instant.now(clock);
        ZoneId zone = reportingConfig.getReportingZone();
        LocalDate endDate = LocalDate.now(clock.withZone(zone));
        LocalDate startDate = endDate.minusDays(reportingConfig.getLookbackDays() - 1L);

        List<UserRecord> rawUsers = userRepository.findAll().stream()
                .sorted(Comparator.comparing(UserRecord::getId))
                .toList();
        List<TransactionRecord> rawTransactions = transactionRepository.findAll();
        List<TransactionAuditRecord> rawAudits = transactionAuditRepository.findAll();
        List<FraudPrediction> rawPredictions = fraudPredictionRepository.findAll().stream()
                .sorted(Comparator.comparing(FraudPrediction::getId))
                .toList();

        List<CustomerExport> customers = rawUsers.stream()
                .map(u -> new CustomerExport(
                        u.getId(),
                        String.format("Customer-%03d", u.getId()),
                        u.getBalance().setScale(2, RoundingMode.HALF_UP),
                        endDate))
                .toList();

        Map<String, TransactionExport> dedupedTx = new LinkedHashMap<>();
        int duplicateTxCount = 0;

        List<TransactionRecord> sortedSuccessful = rawTransactions.stream()
                .filter(t -> t.getStatus() == TransactionStatus.SUCCESS)
                .sorted(Comparator
                        .comparing((TransactionRecord t) -> t.getCompletedAt() != null ? t.getCompletedAt() : t.getCreatedAt())
                        .thenComparing(TransactionRecord::getTransactionId))
                .toList();

        List<TransactionRecord> uniqueSuccessfulRecords = new ArrayList<>();
        for (TransactionRecord tx : sortedSuccessful) {
            if (dedupedTx.containsKey(tx.getTransactionId())) {
                duplicateTxCount++;
                continue;
            }
            Instant tsUtc = tx.getCompletedAt() != null ? tx.getCompletedAt() : tx.getCreatedAt();
            ZonedDateTime zdt = tsUtc.atZone(zone);
            LocalDate localDate = zdt.toLocalDate();
            BigDecimal amount = tx.getAmount().setScale(2, RoundingMode.HALF_UP);
            BigDecimal incentive = tx.getIncentive().setScale(2, RoundingMode.HALF_UP);
            BigDecimal recipientCredit = amount.add(incentive).setScale(2, RoundingMode.HALF_UP);

            dedupedTx.put(tx.getTransactionId(), new TransactionExport(
                    tx.getTransactionId(),
                    tx.getSender().getId(),
                    tx.getRecipient().getId(),
                    amount,
                    incentive,
                    recipientCredit,
                    tx.getStatus().name(),
                    tsUtc,
                    localDate,
                    zdt.format(TIME_FORMATTER),
                    zdt.getHour(),
                    localDate.getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.ENGLISH),
                    localDate.getMonthValue(),
                    localDate.getMonth().getDisplayName(TextStyle.FULL, Locale.ENGLISH),
                    localDate.getYear(),
                    localDate.format(YEAR_MONTH_FORMATTER),
                    isWeekend(localDate.getDayOfWeek()),
                    categorizeAmount(amount)));
            uniqueSuccessfulRecords.add(tx);
        }
        List<TransactionExport> transactions = List.copyOf(dedupedTx.values());

        List<TransactionAttemptExport> attempts = new ArrayList<>();
        for (TransactionRecord tx : uniqueSuccessfulRecords) {
            Instant tsUtc = tx.getCompletedAt() != null ? tx.getCompletedAt() : tx.getCreatedAt();
            ZonedDateTime zdt = tsUtc.atZone(zone);
            LocalDate localDate = zdt.toLocalDate();
            attempts.add(new TransactionAttemptExport(
                    "TX-" + tx.getId(),
                    tx.getTransactionId(),
                    tx.getSender().getId(),
                    tx.getRecipient().getId(),
                    tx.getAmount().setScale(2, RoundingMode.HALF_UP),
                    tx.getStatus().name(),
                    "SETTLED",
                    tsUtc,
                    localDate,
                    zdt.getHour(),
                    localDate.format(YEAR_MONTH_FORMATTER)));
        }
        for (TransactionAuditRecord audit : rawAudits) {
            Instant tsUtc = audit.getCreatedAt();
            ZonedDateTime zdt = tsUtc.atZone(zone);
            LocalDate localDate = zdt.toLocalDate();
            attempts.add(new TransactionAttemptExport(
                    "AUD-" + audit.getId(),
                    audit.getTransactionId(),
                    audit.getSenderId(),
                    audit.getRecipientId(),
                    audit.getAmount() != null ? audit.getAmount().setScale(2, RoundingMode.HALF_UP) : null,
                    audit.getStatus().name(),
                    categorizeFailureReason(audit.getFailureReason()),
                    tsUtc,
                    localDate,
                    zdt.getHour(),
                    localDate.format(YEAR_MONTH_FORMATTER)));
        }
        attempts.sort(Comparator
                .comparing(TransactionAttemptExport::attemptTimestampUtc)
                .thenComparing(TransactionAttemptExport::attemptId));

        Map<String, FraudPrediction> predictionByTxId = new HashMap<>();
        List<FraudPredictionExport> fraudPredictions = new ArrayList<>();
        for (FraudPrediction fp : rawPredictions) {
            predictionByTxId.putIfAbsent(fp.getTransactionId(), fp);
            Instant tsUtc = fp.getCreatedAt();
            ZonedDateTime zdt = tsUtc.atZone(zone);
            LocalDate localDate = zdt.toLocalDate();
            BigDecimal score = fp.getRiskScore() != null
                    ? BigDecimal.valueOf(fp.getRiskScore()).setScale(4, RoundingMode.HALF_UP)
                    : null;
            fraudPredictions.add(new FraudPredictionExport(
                    fp.getId(),
                    fp.getTransactionId(),
                    fp.getPredictionStatus().name(),
                    score,
                    fp.getRiskLevel(),
                    fp.isSuspicious(),
                    fp.getModelVersion(),
                    resolvePredictionSource(fp.getModelVersion(), fp.getPredictionStatus()),
                    tsUtc,
                    localDate,
                    localDate.format(YEAR_MONTH_FORMATTER)));
        }

        List<CustomerSummaryExport> customerSummaries = buildCustomerSummaries(
                rawUsers, uniqueSuccessfulRecords, predictionByTxId, startDate, endDate, zone);

        LocalDate minCalDate = startDate;
        LocalDate maxCalDate = endDate;
        for (TransactionExport tx : transactions) {
            if (tx.transactionDate().isBefore(minCalDate)) minCalDate = tx.transactionDate();
            if (tx.transactionDate().isAfter(maxCalDate)) maxCalDate = tx.transactionDate();
        }
        for (TransactionAttemptExport att : attempts) {
            if (att.attemptDate().isBefore(minCalDate)) minCalDate = att.attemptDate();
            if (att.attemptDate().isAfter(maxCalDate)) maxCalDate = att.attemptDate();
        }
        List<CalendarExport> calendar = buildCalendar(minCalDate, maxCalDate);
        List<ModelPerformanceExport> modelPerformance = buildVerifiedModelPerformance();

        return new ReportingSnapshot(
                nowUtc,
                zone,
                startDate,
                endDate,
                customers,
                transactions,
                attempts,
                fraudPredictions,
                customerSummaries,
                calendar,
                modelPerformance,
                rawUsers.size(),
                rawTransactions.size(),
                rawAudits.size(),
                rawPredictions.size(),
                duplicateTxCount);
    }

    private List<CustomerSummaryExport> buildCustomerSummaries(
            List<UserRecord> users,
            List<TransactionRecord> successfulTxs,
            Map<String, FraudPrediction> predictionByTxId,
            LocalDate startDate,
            LocalDate endDate,
            ZoneId zone) {
        List<CustomerSummaryExport> summaries = new ArrayList<>();
        for (UserRecord user : users) {
            Long cid = user.getId();
            BigDecimal totalSent = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            BigDecimal totalReceived = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            BigDecimal totalIncentives = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            BigDecimal largestSent = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            BigDecimal largestReceived = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            long outCount = 0;
            long inCount = 0;
            long priorCount = 0;
            long completedPreds = 0;
            long suspiciousPreds = 0;
            LocalDate lastTxDate = null;
            Set<LocalDate> activeDaySet = new HashSet<>();

            for (TransactionRecord tx : successfulTxs) {
                boolean isSender = tx.getSender().getId().equals(cid);
                boolean isRecipient = tx.getRecipient().getId().equals(cid);
                if (!isSender && !isRecipient) {
                    continue;
                }
                Instant ts = tx.getCompletedAt() != null ? tx.getCompletedAt() : tx.getCreatedAt();
                LocalDate txDate = ts.atZone(zone).toLocalDate();

                if (txDate.isBefore(startDate)) {
                    priorCount++;
                    continue;
                }
                if (txDate.isAfter(endDate)) {
                    continue;
                }

                activeDaySet.add(txDate);
                if (lastTxDate == null || txDate.isAfter(lastTxDate)) {
                    lastTxDate = txDate;
                }

                BigDecimal amt = tx.getAmount().setScale(2, RoundingMode.HALF_UP);
                BigDecimal inc = tx.getIncentive().setScale(2, RoundingMode.HALF_UP);

                if (isSender) {
                    outCount++;
                    totalSent = totalSent.add(amt);
                    if (amt.compareTo(largestSent) > 0) largestSent = amt;
                }
                if (isRecipient) {
                    inCount++;
                    totalReceived = totalReceived.add(amt);
                    totalIncentives = totalIncentives.add(inc);
                    if (amt.compareTo(largestReceived) > 0) largestReceived = amt;
                }

                FraudPrediction fp = predictionByTxId.get(tx.getTransactionId());
                if (fp != null && fp.getPredictionStatus() == FraudPredictionStatus.COMPLETED) {
                    completedPreds++;
                    if (fp.isSuspicious()) {
                        suspiciousPreds++;
                    }
                }
            }

            long totalTx = outCount + inCount;
            BigDecimal netCashFlow = totalReceived.add(totalIncentives).subtract(totalSent).setScale(2, RoundingMode.HALF_UP);
            BigDecimal avgSent = outCount > 0
                    ? totalSent.divide(BigDecimal.valueOf(outCount), 2, RoundingMode.HALF_UP)
                    : null;
            BigDecimal avgReceived = inCount > 0
                    ? totalReceived.divide(BigDecimal.valueOf(inCount), 2, RoundingMode.HALF_UP)
                    : null;
            BigDecimal coverage = totalTx > 0
                    ? BigDecimal.valueOf(completedPreds * 100.0 / totalTx).setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

            summaries.add(new CustomerSummaryExport(
                    cid,
                    startDate,
                    endDate,
                    user.getBalance().setScale(2, RoundingMode.HALF_UP),
                    totalSent,
                    totalReceived,
                    totalIncentives,
                    netCashFlow,
                    totalTx,
                    outCount,
                    inCount,
                    avgSent,
                    avgReceived,
                    outCount > 0 ? largestSent : null,
                    inCount > 0 ? largestReceived : null,
                    lastTxDate,
                    activeDaySet.size(),
                    classifySegment(totalTx, priorCount),
                    completedPreds,
                    suspiciousPreds,
                    coverage));
        }
        return summaries;
    }

    public List<CalendarExport> buildCalendar(LocalDate startDate, LocalDate endDate) {
        List<CalendarExport> rows = new ArrayList<>();
        LocalDate cursor = startDate;
        WeekFields isoWeek = WeekFields.ISO;
        while (!cursor.isAfter(endDate)) {
            int dateKey = cursor.getYear() * 10000 + cursor.getMonthValue() * 100 + cursor.getDayOfMonth();
            int yearMonthSort = cursor.getYear() * 100 + cursor.getMonthValue();
            int month = cursor.getMonthValue();
            String calQuarter = "Q" + (((month - 1) / 3) + 1);
            int fyStartYear = month >= 4 ? cursor.getYear() : cursor.getYear() - 1;
            int fyEndShort = (fyStartYear + 1) % 100;
            String financialYear = String.format("FY %d-%02d", fyStartYear, fyEndShort);
            String financialQuarter = switch (month) {
                case 4, 5, 6 -> "Q1";
                case 7, 8, 9 -> "Q2";
                case 10, 11, 12 -> "Q3";
                default -> "Q4";
            };

            rows.add(new CalendarExport(
                    dateKey,
                    cursor,
                    cursor.getDayOfMonth(),
                    cursor.getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.ENGLISH),
                    cursor.getDayOfWeek().getValue(),
                    cursor.get(isoWeek.weekOfWeekBasedYear()),
                    month,
                    cursor.getMonth().getDisplayName(TextStyle.FULL, Locale.ENGLISH),
                    calQuarter,
                    cursor.getYear(),
                    cursor.format(YEAR_MONTH_FORMATTER),
                    yearMonthSort,
                    isWeekend(cursor.getDayOfWeek()),
                    financialYear,
                    financialQuarter));
            cursor = cursor.plusDays(1);
        }
        return rows;
    }

    public List<ModelPerformanceExport> buildVerifiedModelPerformance() {
        return List.of(
                new ModelPerformanceExport("1.0.0", "RandomForestClassifier", "PaySim", "VALIDATION", "ALL",
                        bd("0.80"), 980416, 564, 265L, 968948L, 9204L, 299L,
                        null, bd("0.0280"), bd("0.4699"), bd("0.0529"), null, bd("0.2251")),
                new ModelPerformanceExport("1.0.0", "RandomForestClassifier", "PaySim", "TEST", "ALL",
                        bd("0.80"), 918617, 4006, 2043L, 906833L, 7778L, 1963L,
                        bd("0.9894"), bd("0.2080"), bd("0.5100"), bd("0.2955"), bd("0.9436"), bd("0.3972")),
                new ModelPerformanceExport("1.0.0", "RandomForestClassifier", "PaySim", "TEST", "TRANSFER",
                        bd("0.80"), 80221, 2003, null, null, null, null,
                        null, bd("0.1423"), bd("0.4453"), bd("0.2156"), null, bd("0.2451")),
                new ModelPerformanceExport("1.0.0", "RandomForestClassifier", "PaySim", "TEST", "CASH_OUT",
                        bd("0.80"), 310302, 2003, null, null, null, null,
                        null, bd("0.3241"), bd("0.5746"), bd("0.4145"), null, bd("0.5121")),
                new ModelPerformanceExport("1.1.0", "RandomForestClassifier", "PaySim", "VALIDATION", "ALL",
                        bd("0.95"), 980416, 564, 189L, 978840L, 1012L, 375L,
                        null, bd("0.1574"), bd("0.3351"), bd("0.2142"), null, bd("0.2475")),
                new ModelPerformanceExport("1.1.0", "RandomForestClassifier", "PaySim", "VALIDATION", "TRANSFER",
                        bd("0.95"), 83440, 282, 71L, 82220L, 938L, 211L,
                        null, bd("0.0704"), bd("0.2518"), bd("0.1100"), null, bd("0.0935")),
                new ModelPerformanceExport("1.1.0", "RandomForestClassifier", "PaySim", "VALIDATION", "CASH_OUT",
                        bd("0.95"), 344551, 282, 118L, 344195L, 74L, 164L,
                        null, bd("0.6146"), bd("0.4184"), bd("0.4979"), null, bd("0.4285")),
                new ModelPerformanceExport("1.1.0", "RandomForestClassifier", "PaySim", "TEST", "ALL",
                        bd("0.95"), 918617, 4006, 1533L, 913196L, 1415L, 2473L,
                        null, bd("0.5200"), bd("0.3827"), bd("0.4409"), null, bd("0.4069")),
                new ModelPerformanceExport("1.1.0", "RandomForestClassifier", "PaySim", "TEST", "TRANSFER",
                        bd("0.95"), 80221, 2003, 615L, 77254L, 964L, 1388L,
                        null, bd("0.3895"), bd("0.3070"), bd("0.3434"), null, bd("0.2495")),
                new ModelPerformanceExport("1.1.0", "RandomForestClassifier", "PaySim", "TEST", "CASH_OUT",
                        bd("0.95"), 310302, 2003, 918L, 307848L, 451L, 1085L,
                        null, bd("0.6706"), bd("0.4583"), bd("0.5445"), null, bd("0.5245"))
        );
    }

    public static String categorizeAmount(BigDecimal amount) {
        if (amount.compareTo(new BigDecimal("1000.00")) < 0) return "SMALL";
        if (amount.compareTo(new BigDecimal("10000.00")) < 0) return "MEDIUM";
        if (amount.compareTo(new BigDecimal("50000.00")) < 0) return "LARGE";
        return "VERY_LARGE";
    }

    public static String categorizeFailureReason(String reason) {
        if (reason == null || reason.isBlank()) return "OTHER";
        String lower = reason.toLowerCase(Locale.ROOT);
        if (lower.contains("insufficient")) return "INSUFFICIENT_BALANCE";
        if (lower.contains("amount") || lower.contains("greater than zero")) return "INVALID_AMOUNT";
        if (lower.contains("sender not found")) return "INVALID_SENDER";
        if (lower.contains("recipient not found")) return "INVALID_RECIPIENT";
        if (lower.contains("same")) return "SELF_TRANSFER";
        if (lower.contains("duplicate") || lower.contains("idempoten")) return "DUPLICATE_TRANSACTION";
        if (lower.contains("concurrent") || lower.contains("optimistic")) return "CONCURRENT_UPDATE";
        if (lower.contains("transient") || lower.contains("system") || lower.contains("database")) return "SYSTEM_ERROR";
        return "OTHER";
    }

    public static String classifySegment(long periodTxCount, long priorTxCount) {
        if (periodTxCount >= 30) return "HIGH_ACTIVITY";
        if (periodTxCount >= 10) return "MODERATE_ACTIVITY";
        if (periodTxCount >= 1) return "LOW_ACTIVITY";
        if (priorTxCount > 0) return "INACTIVE";
        return "INSUFFICIENT_DATA";
    }

    public static String resolvePredictionSource(String modelVersion, FraudPredictionStatus status) {
        if (status == FraudPredictionStatus.NOT_EVALUATED || modelVersion == null) {
            return "NOT_EVALUATED";
        }
        if ("synthetic-demo-fixture".equalsIgnoreCase(modelVersion)) {
            return "SYNTHETIC_DEMO_FIXTURE";
        }
        return "ML_SERVICE";
    }

    private static boolean isWeekend(DayOfWeek dow) {
        return dow == DayOfWeek.SATURDAY || dow == DayOfWeek.SUNDAY;
    }

    private static BigDecimal bd(String value) {
        return new BigDecimal(value);
    }
}
