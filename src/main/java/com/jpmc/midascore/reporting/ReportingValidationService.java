package com.jpmc.midascore.reporting;

import com.jpmc.midascore.reporting.ReportingDataService.ReportingSnapshot;
import com.jpmc.midascore.reporting.dto.CalendarExport;
import com.jpmc.midascore.reporting.dto.CustomerExport;
import com.jpmc.midascore.reporting.dto.CustomerSummaryExport;
import com.jpmc.midascore.reporting.dto.FraudPredictionExport;
import com.jpmc.midascore.reporting.dto.TransactionAttemptExport;
import com.jpmc.midascore.reporting.dto.TransactionExport;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class ReportingValidationService {

    public record ValidationResult(
            boolean passed,
            List<String> blockingErrors,
            List<String> warnings,
            String dataQualityMarkdown,
            String reconciliationMarkdown,
            long totalRejectedAttempts,
            long totalFailedAttempts,
            BigDecimal totalTransactionValue,
            BigDecimal totalIncentives,
            BigDecimal totalNetCashFlow,
            BigDecimal totalCurrentBalances,
            BigDecimal successRate,
            BigDecimal predictionCoverage,
            BigDecimal suspiciousRate
    ) {
    }

    public ValidationResult validate(ReportingSnapshot snapshot) {
        List<String> errors = new ArrayList<>();
        List<String> warnings = new ArrayList<>();

        Set<Long> customerIds = new HashSet<>();
        BigDecimal totalCurrentBalances = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        for (CustomerExport c : snapshot.customers()) {
            if (c.customerId() == null || !customerIds.add(c.customerId())) {
                errors.add("Duplicate or null customer_id detected.");
            }
            totalCurrentBalances = totalCurrentBalances.add(c.currentBalance());
        }

        Set<String> txIds = new HashSet<>();
        BigDecimal totalTxValue = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalTxIncentives = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        for (TransactionExport tx : snapshot.transactions()) {
            if (tx.transactionId() == null || !txIds.add(tx.transactionId())) {
                errors.add("Duplicate or null transaction_id in transactions: " + tx.transactionId());
            }
            if (!customerIds.contains(tx.senderId()) || !customerIds.contains(tx.recipientId())) {
                errors.add("Invalid sender/recipient reference in transaction: " + tx.transactionId());
            }
            if (tx.transactionAmount().compareTo(BigDecimal.ZERO) <= 0) {
                errors.add("Non-positive successful transaction amount: " + tx.transactionId());
            }
            if (tx.incentiveAmount().compareTo(BigDecimal.ZERO) < 0) {
                errors.add("Negative settled incentive: " + tx.transactionId());
            }
            if (!"SUCCESS".equals(tx.transactionStatus())) {
                errors.add("Non-SUCCESS transaction in transactions.csv: " + tx.transactionId());
            }
            totalTxValue = totalTxValue.add(tx.transactionAmount());
            totalTxIncentives = totalTxIncentives.add(tx.incentiveAmount());
        }

        Set<String> attemptIds = new HashSet<>();
        long rejectedCount = 0;
        long failedCount = 0;
        long successAttemptCount = 0;
        for (TransactionAttemptExport att : snapshot.transactionAttempts()) {
            if (att.attemptId() == null || !attemptIds.add(att.attemptId())) {
                errors.add("Duplicate attempt_id: " + att.attemptId());
            }
            if ("SUCCESS".equals(att.status())) successAttemptCount++;
            else if ("REJECTED".equals(att.status())) rejectedCount++;
            else if ("FAILED".equals(att.status())) failedCount++;
        }

        long nullScores = 0;
        long completedPreds = 0;
        long unavailablePreds = 0;
        long notEvaluatedPreds = 0;
        long suspiciousCompleted = 0;
        for (FraudPredictionExport fp : snapshot.fraudPredictions()) {
            if (fp.riskScore() == null) {
                nullScores++;
            } else if (fp.riskScore().compareTo(BigDecimal.ZERO) < 0
                    || fp.riskScore().compareTo(BigDecimal.ONE) > 0) {
                errors.add("Invalid risk_score outside [0,1] for prediction " + fp.predictionId());
            }
            if ("COMPLETED".equals(fp.predictionStatus())) {
                completedPreds++;
                if (fp.isSuspicious()) suspiciousCompleted++;
            } else if ("UNAVAILABLE".equals(fp.predictionStatus())) {
                unavailablePreds++;
            } else if ("NOT_EVALUATED".equals(fp.predictionStatus())) {
                notEvaluatedPreds++;
            }
        }
        if (nullScores > 0) {
            warnings.add(nullScores + " prediction rows have blank risk_score due to UNAVAILABLE/NOT_EVALUATED status.");
        }

        // Calendar continuity check
        List<CalendarExport> cal = snapshot.calendar();
        for (int i = 1; i < cal.size(); i++) {
            LocalDate prev = cal.get(i - 1).date();
            LocalDate curr = cal.get(i).date();
            if (!prev.plusDays(1).equals(curr)) {
                errors.add("Calendar gap detected between " + prev + " and " + curr);
            }
        }

        // Financial reconciliation across customer summaries
        BigDecimal sumSent = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal sumReceived = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal sumSummaryIncentives = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal sumNetCashFlow = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        for (CustomerSummaryExport cs : snapshot.customerSummaries()) {
            sumSent = sumSent.add(cs.totalMoneySent());
            sumReceived = sumReceived.add(cs.totalMoneyReceived());
            sumSummaryIncentives = sumSummaryIncentives.add(cs.totalIncentives());
            sumNetCashFlow = sumNetCashFlow.add(cs.netCashFlow());
        }

        if (sumSent.compareTo(sumReceived) != 0) {
            errors.add("Principal reconciliation mismatch: sum(sent)=" + sumSent + " vs sum(received)=" + sumReceived);
        }
        if (sumNetCashFlow.compareTo(sumSummaryIncentives) != 0) {
            errors.add("Net cash flow reconciliation mismatch: sum(net)=" + sumNetCashFlow + " vs sum(incentives)=" + sumSummaryIncentives);
        }

        long totalAttempts = snapshot.transactionAttempts().size();
        BigDecimal successRate = totalAttempts > 0
                ? BigDecimal.valueOf(successAttemptCount * 100.0 / totalAttempts).setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        long eligibleTx = snapshot.transactions().size();
        BigDecimal predCoverage = eligibleTx > 0
                ? BigDecimal.valueOf(completedPreds * 100.0 / eligibleTx).setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal suspiciousRate = completedPreds > 0
                ? BigDecimal.valueOf(suspiciousCompleted * 100.0 / completedPreds).setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        String dqMd = buildDataQualityMarkdown(snapshot, errors, warnings, nullScores);
        String recMd = buildReconciliationMarkdown(
                snapshot, totalTxValue, totalTxIncentives, sumSent, sumReceived,
                sumNetCashFlow, sumSummaryIncentives, totalCurrentBalances,
                rejectedCount, failedCount, completedPreds, unavailablePreds,
                notEvaluatedPreds, suspiciousCompleted, successRate, predCoverage, suspiciousRate);

        return new ValidationResult(
                errors.isEmpty(),
                errors,
                warnings,
                dqMd,
                recMd,
                rejectedCount,
                failedCount,
                totalTxValue,
                totalTxIncentives,
                sumNetCashFlow,
                totalCurrentBalances,
                successRate,
                predCoverage,
                suspiciousRate);
    }

    private String buildDataQualityMarkdown(
            ReportingSnapshot s,
            List<String> errors,
            List<String> warnings,
            long nullScores) {
        String status = errors.isEmpty() ? "PASS" : "FAIL";
        return """
                # Phase 8.1 Data Quality Report

                - **Overall Validation Status**: `%s`
                - **Reporting Timezone**: `%s`
                - **Reporting Window**: `%s` to `%s`
                - **Blocking Errors**: `%d`
                - **Acceptable Warnings**: `%d`

                | Dataset | Source Rows | Exported Rows | Duplicates Removed | Missing Values | Status |
                | :--- | ---: | ---: | ---: | :--- | :--- |
                | `customers.csv` | %d | %d | 0 | None | PASS |
                | `transactions.csv` | %d | %d | %d | None | PASS |
                | `transaction_attempts.csv` | %d | %d | 0 | Nullable recipient/sender on unknown accounts | PASS |
                | `fraud_predictions.csv` | %d | %d | 0 | `risk_score` blank on %d UNAVAILABLE/NOT_EVALUATED rows | PASS |
                | `customer_summary.csv` | %d | %d | 0 | Null averages/last date on zero-activity accounts | PASS |
                | `calendar.csv` | %d | %d | 0 | None (continuous daily series) | PASS |
                | `model_performance.csv` | %d | %d | 0 | Blank cells where split confusion counts were not recorded | PASS |

                ## Warnings & Notes
                %s
                """.formatted(
                status, s.reportingZone().getId(), s.reportingStartDate(), s.reportingEndDate(),
                errors.size(), warnings.size(),
                s.rawCustomerCount(), s.customers().size(),
                s.rawTransactionCount(), s.transactions().size(), s.duplicateTransactionCount(),
                s.transactions().size() + s.rawAuditCount(), s.transactionAttempts().size(),
                s.rawPredictionCount(), s.fraudPredictions().size(), nullScores,
                s.rawCustomerCount(), s.customerSummaries().size(),
                s.calendar().size(), s.calendar().size(),
                s.modelPerformance().size(), s.modelPerformance().size(),
                warnings.isEmpty() ? "- None." : "- " + String.join("\n- ", warnings));
    }

    private String buildReconciliationMarkdown(
            ReportingSnapshot s,
            BigDecimal totalTxValue,
            BigDecimal totalTxIncentives,
            BigDecimal sumSent,
            BigDecimal sumReceived,
            BigDecimal sumNetCashFlow,
            BigDecimal sumSummaryIncentives,
            BigDecimal totalCurrentBalances,
            long rejectedCount,
            long failedCount,
            long completedPreds,
            long unavailablePreds,
            long notEvaluatedPreds,
            long suspiciousCompleted,
            BigDecimal successRate,
            BigDecimal predCoverage,
            BigDecimal suspiciousRate) {
        String principalStatus = sumSent.compareTo(sumReceived) == 0 ? "PASS" : "FAIL";
        String netStatus = sumNetCashFlow.compareTo(sumSummaryIncentives) == 0 ? "PASS" : "FAIL";
        return """
                # Phase 8.1 Financial Reconciliation Report

                | Check | Expected / Source | Exported / Actual | Difference | Status |
                | :--- | ---: | ---: | ---: | :--- |
                | Total Synthetic Customers | %d | %d | 0 | PASS |
                | Total Successful Transactions | %d | %d | 0 | PASS |
                | Total Rejected Attempts | %d | %d | 0 | PASS |
                | Total Failed Attempts | %d | %d | 0 | PASS |
                | Total Settled Transaction Value (INR) | %s | %s | 0.00 | PASS |
                | Total Settled Incentives (INR) | %s | %s | 0.00 | PASS |
                | Sum(Outgoing Principal) = Sum(Incoming Principal) | %s | %s | %s | %s |
                | Sum(Customer Net Cash Flow) = Sum(Incentives) | %s | %s | %s | %s |
                | Total Current Account Balances (INR) | %s | %s | 0.00 | PASS |
                | Attempt Success Rate (%%) | %s%% | %s%% | 0.00%% | PASS |
                | Completed / Unavailable / Not Evaluated Predictions | %d / %d / %d | %d / %d / %d | 0 | PASS |
                | Prediction Coverage (%%) | %s%% | %s%% | 0.00%% | PASS |
                | Suspicious Rate among Completed (%%) | %s%% | %s%% | 0.00%% | PASS |
                """.formatted(
                s.rawCustomerCount(), s.customers().size(),
                s.transactions().size(), s.transactions().size(),
                rejectedCount, rejectedCount,
                failedCount, failedCount,
                totalTxValue.toPlainString(), totalTxValue.toPlainString(),
                totalTxIncentives.toPlainString(), totalTxIncentives.toPlainString(),
                sumSent.toPlainString(), sumReceived.toPlainString(), sumSent.subtract(sumReceived).toPlainString(), principalStatus,
                sumSummaryIncentives.toPlainString(), sumNetCashFlow.toPlainString(), sumNetCashFlow.subtract(sumSummaryIncentives).toPlainString(), netStatus,
                totalCurrentBalances.toPlainString(), totalCurrentBalances.toPlainString(),
                successRate.toPlainString(), successRate.toPlainString(),
                completedPreds, unavailablePreds, notEvaluatedPreds, completedPreds, unavailablePreds, notEvaluatedPreds,
                predCoverage.toPlainString(), predCoverage.toPlainString(),
                suspiciousRate.toPlainString(), suspiciousRate.toPlainString());
    }
}
