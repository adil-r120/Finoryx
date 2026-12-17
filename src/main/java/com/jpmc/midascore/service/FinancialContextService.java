package com.jpmc.midascore.service;

import com.jpmc.midascore.component.DatabaseConduit;
import com.jpmc.midascore.dto.analytics.*;
import com.jpmc.midascore.entity.*;
import com.jpmc.midascore.repository.FraudPredictionRepository;
import com.jpmc.midascore.security.AuthenticatedUser;
import com.jpmc.midascore.service.AnalyticsDateService.DateRange;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;

/**
 * Retrieves strictly authorized, PII-free financial context for the AI assistant
 * by reusing Phase 4 analytics services and Phase 5 ownership rules.
 */
@Service
public class FinancialContextService {

    private final DatabaseConduit databaseConduit;
    private final CustomerAnalyticsService customerAnalyticsService;
    private final FinancialAnalyticsService financialAnalyticsService;
    private final FraudAnalyticsService fraudAnalyticsService;
    private final FraudPredictionRepository fraudPredictionRepository;

    public FinancialContextService(
            DatabaseConduit databaseConduit,
            CustomerAnalyticsService customerAnalyticsService,
            FinancialAnalyticsService financialAnalyticsService,
            FraudAnalyticsService fraudAnalyticsService,
            FraudPredictionRepository fraudPredictionRepository) {
        this.databaseConduit = databaseConduit;
        this.customerAnalyticsService = customerAnalyticsService;
        this.financialAnalyticsService = financialAnalyticsService;
        this.fraudAnalyticsService = fraudAnalyticsService;
        this.fraudPredictionRepository = fraudPredictionRepository;
    }

    public record FinancialContextResult(
            boolean authorized,
            boolean dataAvailable,
            boolean preferLocalOnly,
            String deterministicAnswer,
            Map<String, Object> sanitizedContext,
            Set<String> allowedNumbers
    ) {
    }

    public FinancialContextResult buildContext(
            AuthenticatedUser user,
            FinancialIntent intent,
            DateRange range) {
        if (intent == FinancialIntent.HELP) {
            return new FinancialContextResult(
                    true, true, true,
                    "I am your read-only MidasCore Financial Assistant. You can ask about balances, transaction history, cash flow, monthly summaries, rejection reasons, or fraud monitoring status.",
                    Map.of("intent", "HELP", "role", user.role().name()),
                    Set.of()
            );
        }
        if (intent == FinancialIntent.UNSUPPORTED) {
            return new FinancialContextResult(
                    true, false, true,
                    "I can only answer read-only questions about authorized financial data, analytics, and fraud monitoring in MidasCore.",
                    Map.of("intent", "UNSUPPORTED"),
                    Set.of()
            );
        }

        return switch (user.role()) {
            case CUSTOMER -> buildCustomerContext(user, intent, range);
            case ANALYST -> buildAnalystContext(intent, range);
            case ADMIN -> buildAdminContext(user, intent, range);
        };
    }

    private FinancialContextResult buildCustomerContext(
            AuthenticatedUser user, FinancialIntent intent, DateRange range) {
        Long accountId = user.financialAccountId();
        if (accountId == null) {
            return noData("No financial account is linked to your profile.");
        }
        UserRecord account = databaseConduit.findById(accountId);
        if (account == null) {
            return noData("Financial account could not be found.");
        }

        String start = range.startDate().toString();
        String end = range.endDate().toString();
        CustomerProfileResponse profile = customerAnalyticsService.getCustomerProfile(accountId, start, end);

        return switch (intent) {
            case BALANCE_INQUIRY -> {
                String bal = formatMoney(account.getBalance());
                yield new FinancialContextResult(
                        true, true, true,
                        "Your current account balance is " + bal + ".",
                        Map.of("intent", intent.name(), "currentBalance", bal),
                        collectNumbers(bal)
                );
            }
            case TRANSACTION_HISTORY -> {
                List<TransactionRecord> own = databaseConduit.findAllTransactions().stream()
                        .filter(tx -> tx.getSender().getId().equals(accountId) || tx.getRecipient().getId().equals(accountId))
                        .limit(5)
                        .toList();
                if (own.isEmpty()) {
                    yield noData("You have no settled transactions yet.");
                }
                StringBuilder sb = new StringBuilder("Your latest " + own.size() + " settled transactions: ");
                Set<String> nums = new HashSet<>();
                nums.add(String.valueOf(own.size()));
                for (int i = 0; i < own.size(); i++) {
                    TransactionRecord tx = own.get(i);
                    String dir = tx.getSender().getId().equals(accountId) ? "Sent" : "Received";
                    String amt = formatMoney(tx.getAmount());
                    nums.add(tx.getAmount().setScale(2, RoundingMode.HALF_UP).toPlainString());
                    sb.append(String.format("%s %s on %s", dir, amt, tx.getCreatedAt().toString().substring(0, 10)));
                    if (i < own.size() - 1) sb.append("; ");
                }
                yield new FinancialContextResult(true, true, true, sb.toString(),
                        Map.of("intent", intent.name(), "count", own.size()), nums);
            }
            case TOTAL_SENT -> {
                String out = formatMoney(profile.totalOutgoing());
                yield contextWithPrompt(intent, "You transferred " + out + " across " + profile.sentTransactionCount() + " outgoing transactions from " + start + " to " + end + ".",
                        Map.of("intent", intent.name(), "period", start + " to " + end, "totalOutgoing", profile.totalOutgoing(), "sentCount", profile.sentTransactionCount()),
                        profile.totalOutgoing(), BigDecimal.valueOf(profile.sentTransactionCount()));
            }
            case TOTAL_RECEIVED -> {
                String in = formatMoney(profile.totalIncoming());
                yield contextWithPrompt(intent, "You received " + in + " across " + profile.receivedTransactionCount() + " incoming transactions from " + start + " to " + end + ".",
                        Map.of("intent", intent.name(), "period", start + " to " + end, "totalIncoming", profile.totalIncoming(), "receivedCount", profile.receivedTransactionCount()),
                        profile.totalIncoming(), BigDecimal.valueOf(profile.receivedTransactionCount()));
            }
            case INCENTIVE_SUMMARY -> {
                String inc = formatMoney(profile.totalIncentives());
                yield contextWithPrompt(intent, "Your earned incentives total " + inc + " from " + start + " to " + end + ".",
                        Map.of("intent", intent.name(), "period", start + " to " + end, "totalIncentives", profile.totalIncentives()),
                        profile.totalIncentives());
            }
            case CASH_FLOW, MONTHLY_SUMMARY, CUSTOMER_ACTIVITY, CUSTOMER_SEGMENT -> {
                String ans = String.format("From %s to %s: incoming %s, outgoing %s, incentives %s, net cash flow %s, total transactions %d, activity segment %s.",
                        start, end, formatMoney(profile.totalIncoming()), formatMoney(profile.totalOutgoing()),
                        formatMoney(profile.totalIncentives()), formatMoney(profile.netFlow()),
                        profile.transactionCount(), profile.customerSegment());
                yield contextWithPrompt(intent, ans,
                        Map.of("intent", intent.name(), "period", start + " to " + end,
                                "totalIncoming", profile.totalIncoming(), "totalOutgoing", profile.totalOutgoing(),
                                "totalIncentives", profile.totalIncentives(), "netFlow", profile.netFlow(),
                                "transactionCount", profile.transactionCount(), "segment", profile.customerSegment()),
                        profile.totalIncoming(), profile.totalOutgoing(), profile.totalIncentives(),
                        profile.netFlow(), BigDecimal.valueOf(profile.transactionCount()));
            }
            case FRAUD_EXPLANATION, FRAUD_SUMMARY -> {
                long flagged = profile.suspiciousTransactions();
                String ans = flagged > 0
                        ? String.format("You have %d flagged transaction(s) in monitoring mode from %s to %s (completed predictions: %d). The model evaluates pre-transaction factors such as amount, transaction type, and time; a flag does not confirm fraud.",
                        flagged, start, end, profile.completedPredictions())
                        : String.format("None of your evaluated transactions were flagged as suspicious from %s to %s (completed predictions: %d).",
                        start, end, profile.completedPredictions());
                yield contextWithPrompt(intent, ans,
                        Map.of("intent", intent.name(), "period", start + " to " + end,
                                "suspiciousTransactions", flagged, "completedPredictions", profile.completedPredictions()),
                        BigDecimal.valueOf(flagged), BigDecimal.valueOf(profile.completedPredictions()));
            }
            case FINANCIAL_COMPARISON -> {
                long days = ChronoUnit.DAYS.between(range.startDate(), range.endDate()) + 1;
                LocalDate prevEnd = range.startDate().minusDays(1);
                LocalDate prevStart = prevEnd.minusDays(days - 1);
                CustomerProfileResponse previous = customerAnalyticsService.getCustomerProfile(
                        accountId, prevStart.toString(), prevEnd.toString());

                BigDecimal incomingDelta = profile.totalIncoming().subtract(previous.totalIncoming());
                BigDecimal outgoingDelta = profile.totalOutgoing().subtract(previous.totalOutgoing());
                BigDecimal incentiveDelta = profile.totalIncentives().subtract(previous.totalIncentives());
                BigDecimal netFlowDelta = profile.netFlow().subtract(previous.netFlow());

                String ans = String.format(
                        "Personal comparison (%s to %s vs %s to %s): incoming %s vs %s (change %s), outgoing %s vs %s (change %s), incentives %s vs %s (change %s), net cash flow %s vs %s (change %s).",
                        start, end, prevStart, prevEnd,
                        formatMoney(profile.totalIncoming()), formatMoney(previous.totalIncoming()), formatMoney(incomingDelta),
                        formatMoney(profile.totalOutgoing()), formatMoney(previous.totalOutgoing()), formatMoney(outgoingDelta),
                        formatMoney(profile.totalIncentives()), formatMoney(previous.totalIncentives()), formatMoney(incentiveDelta),
                        formatMoney(profile.netFlow()), formatMoney(previous.netFlow()), formatMoney(netFlowDelta));

                Map<String, Object> compCtx = new LinkedHashMap<>();
                compCtx.put("intent", intent.name());
                compCtx.put("currentPeriod", start + " to " + end);
                compCtx.put("previousPeriod", prevStart + " to " + prevEnd);
                compCtx.put("currentIncoming", profile.totalIncoming());
                compCtx.put("previousIncoming", previous.totalIncoming());
                compCtx.put("incomingChange", incomingDelta);
                compCtx.put("currentOutgoing", profile.totalOutgoing());
                compCtx.put("previousOutgoing", previous.totalOutgoing());
                compCtx.put("outgoingChange", outgoingDelta);
                compCtx.put("currentIncentives", profile.totalIncentives());
                compCtx.put("previousIncentives", previous.totalIncentives());
                compCtx.put("incentiveChange", incentiveDelta);
                compCtx.put("currentNetFlow", profile.netFlow());
                compCtx.put("previousNetFlow", previous.netFlow());
                compCtx.put("netFlowChange", netFlowDelta);

                yield contextWithPrompt(intent, ans, compCtx,
                        profile.totalIncoming(), previous.totalIncoming(), incomingDelta.abs(),
                        profile.totalOutgoing(), previous.totalOutgoing(), outgoingDelta.abs(),
                        profile.totalIncentives(), previous.totalIncentives(), incentiveDelta.abs(),
                        profile.netFlow(), previous.netFlow(), netFlowDelta.abs());
            }
            case TRANSACTION_TRENDS -> {
                var activity = customerAnalyticsService.getCustomerCashFlow(accountId, start, end, "DAILY");
                int buckets = activity.cashFlow() != null ? activity.cashFlow().size() : 0;
                String ans = String.format(
                        "Your personal transaction activity from %s to %s covers %d daily bucket(s): %d transactions, incoming %s, outgoing %s, net cash flow %s.",
                        start, end, buckets, profile.transactionCount(),
                        formatMoney(profile.totalIncoming()), formatMoney(profile.totalOutgoing()),
                        formatMoney(profile.netFlow()));
                yield contextWithPrompt(intent, ans,
                        Map.of("intent", intent.name(), "period", start + " to " + end,
                                "dailyBuckets", buckets, "transactionCount", profile.transactionCount(),
                                "totalIncoming", profile.totalIncoming(), "totalOutgoing", profile.totalOutgoing(),
                                "netFlow", profile.netFlow()),
                        BigDecimal.valueOf(buckets), BigDecimal.valueOf(profile.transactionCount()),
                        profile.totalIncoming(), profile.totalOutgoing(), profile.netFlow());
            }
            case PLATFORM_OVERVIEW, TRANSACTION_STATUS, REJECTION_ANALYSIS ->
                    denied("Platform-wide analytics are restricted to administrators and analysts.");
            default -> noData("Could not classify request.");
        };
    }

    private FinancialContextResult buildAnalystContext(FinancialIntent intent, DateRange range) {
        if (intent == FinancialIntent.BALANCE_INQUIRY || intent == FinancialIntent.TRANSACTION_HISTORY
                || intent == FinancialIntent.TOTAL_SENT || intent == FinancialIntent.TOTAL_RECEIVED
                || intent == FinancialIntent.INCENTIVE_SUMMARY || intent == FinancialIntent.CASH_FLOW) {
            return denied("Analysts can only access aggregate analytics, not individual customer accounts or transfers.");
        }
        return buildAggregateContext(intent, range);
    }

    private FinancialContextResult buildAdminContext(AuthenticatedUser user, FinancialIntent intent, DateRange range) {
        if (intent == FinancialIntent.BALANCE_INQUIRY && user.financialAccountId() != null) {
            return buildCustomerContext(user, intent, range);
        }
        if (intent == FinancialIntent.BALANCE_INQUIRY || intent == FinancialIntent.TRANSACTION_HISTORY) {
            return buildAggregateContext(FinancialIntent.PLATFORM_OVERVIEW, range);
        }
        return buildAggregateContext(intent, range);
    }

    private FinancialContextResult buildAggregateContext(FinancialIntent intent, DateRange range) {
        String start = range.startDate().toString();
        String end = range.endDate().toString();

        return switch (intent) {
            case PLATFORM_OVERVIEW, MONTHLY_SUMMARY, TRANSACTION_STATUS, REJECTION_ANALYSIS, TRANSACTION_TRENDS -> {
                FinancialOverviewResponse ov = financialAnalyticsService.getFinancialOverview(start, end);
                String ans = String.format("Platform overview (%s to %s): %d successful transfers totaling %s, %d rejected, %d failed, success rate %s%%, active customers %d, suspicious alerts %d.",
                        start, end, ov.successfulTransactions(), formatMoney(ov.totalTransactionValue()),
                        ov.rejectedTransactions(), ov.failedTransactions(),
                        ov.successRate() != null ? ov.successRate() : "N/A",
                        ov.activeCustomers(), ov.suspiciousTransactions());
                yield contextWithPrompt(intent, ans,
                        Map.of("intent", intent.name(), "period", start + " to " + end,
                                "successfulTransactions", ov.successfulTransactions(),
                                "totalTransactionValue", ov.totalTransactionValue(),
                                "rejectedTransactions", ov.rejectedTransactions(),
                                "failedTransactions", ov.failedTransactions(),
                                "activeCustomers", ov.activeCustomers(),
                                "suspiciousTransactions", ov.suspiciousTransactions()),
                        ov.totalTransactionValue(), ov.totalIncentives(), ov.averageTransactionValue(),
                        BigDecimal.valueOf(ov.successfulTransactions()), BigDecimal.valueOf(ov.rejectedTransactions()),
                        BigDecimal.valueOf(ov.failedTransactions()), BigDecimal.valueOf(ov.activeCustomers()),
                        BigDecimal.valueOf(ov.suspiciousTransactions()), ov.successRate());
            }
            case FINANCIAL_COMPARISON -> {
                FinancialComparisonResponse comp = financialAnalyticsService.getFinancialComparison(start, end, "PREVIOUS_PERIOD");
                var valComp = comp.comparisons().get(0);
                String pctStr = valComp.percentageChange() != null ? valComp.percentageChange() + "%" : "N/A";
                String ans = String.format("Transaction value comparison (%s..%s vs %s..%s): current %s vs previous %s (%s, %s).",
                        comp.currentStartDate(), comp.currentEndDate(), comp.previousStartDate(), comp.previousEndDate(),
                        formatMoney(valComp.currentValue()), formatMoney(valComp.previousValue()), pctStr, valComp.direction());
                yield contextWithPrompt(intent, ans,
                        Map.of("intent", intent.name(), "currentValue", valComp.currentValue(),
                                "previousValue", valComp.previousValue(), "direction", valComp.direction()),
                        valComp.currentValue(), valComp.previousValue(), valComp.absoluteChange(), valComp.percentageChange());
            }
            case CUSTOMER_SEGMENT, CUSTOMER_ACTIVITY -> {
                CustomerActivityResponse segs = customerAnalyticsService.getCustomerSegments(start, end);
                StringBuilder sb = new StringBuilder("Customer segmentation (" + start + " to " + end + "): ");
                List<BigDecimal> nums = new ArrayList<>();
                for (var s : segs.segments()) {
                    sb.append(s.segment()).append("=").append(s.customerCount()).append(" (").append(s.customerPercentage()).append("%); ");
                    nums.add(BigDecimal.valueOf(s.customerCount()));
                    nums.add(s.customerPercentage());
                }
                yield contextWithPrompt(intent, sb.toString(), Map.of("intent", intent.name(), "segments", segs.segments()),
                        nums.toArray(new BigDecimal[0]));
            }
            case FRAUD_SUMMARY, FRAUD_EXPLANATION -> {
                FraudAnalyticsResponse fr = fraudAnalyticsService.getFraudOverview(start, end);
                String ans = String.format("Fraud monitoring (%s to %s): %d total predictions (%d completed, %d unavailable, %d not evaluated), %d suspicious alerts, coverage %s%%, suspicious rate %s%%.",
                        start, end, fr.totalPredictions(), fr.completedPredictions(), fr.unavailablePredictions(),
                        fr.notEvaluatedPredictions(), fr.suspiciousTransactions(),
                        fr.predictionCoverage() != null ? fr.predictionCoverage() : "N/A",
                        fr.suspiciousRate() != null ? fr.suspiciousRate() : "N/A");
                yield contextWithPrompt(intent, ans,
                        Map.of("intent", intent.name(), "completedPredictions", fr.completedPredictions(),
                                "suspiciousTransactions", fr.suspiciousTransactions(),
                                "unavailablePredictions", fr.unavailablePredictions()),
                        BigDecimal.valueOf(fr.totalPredictions()), BigDecimal.valueOf(fr.completedPredictions()),
                        BigDecimal.valueOf(fr.unavailablePredictions()), BigDecimal.valueOf(fr.suspiciousTransactions()),
                        fr.predictionCoverage(), fr.suspiciousRate());
            }
            default -> noData("Unsupported aggregate query.");
        };
    }

    private FinancialContextResult contextWithPrompt(
            FinancialIntent intent, String deterministicAnswer, Map<String, Object> ctx, BigDecimal... allowed) {
        Set<String> nums = new HashSet<>();
        for (BigDecimal b : allowed) {
            if (b != null) {
                nums.add(b.stripTrailingZeros().toPlainString());
                nums.add(b.setScale(2, RoundingMode.HALF_UP).toPlainString());
            }
        }
        return new FinancialContextResult(true, true, false, deterministicAnswer, ctx, nums);
    }

    private FinancialContextResult noData(String msg) {
        return new FinancialContextResult(true, false, true, msg, Map.of(), Set.of());
    }

    private FinancialContextResult denied(String msg) {
        return new FinancialContextResult(false, false, true, msg, Map.of(), Set.of());
    }

    private static String formatMoney(BigDecimal val) {
        BigDecimal v = val != null ? val.setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        return v.toPlainString();
    }

    private static Set<String> collectNumbers(String formatted) {
        return Set.of(formatted);
    }
}
