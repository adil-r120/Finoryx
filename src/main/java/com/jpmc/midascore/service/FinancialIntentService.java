package com.jpmc.midascore.service;

import com.jpmc.midascore.entity.FinancialIntent;
import com.jpmc.midascore.service.AnalyticsDateService.DateRange;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Deterministic English & Hinglish intent classifier, prompt-injection guard,
 * and natural-language date-range parser.
 */
@Service
public class FinancialIntentService {

    private static final Pattern EXPLICIT_RANGE = Pattern.compile("(\\d{4}-\\d{2}-\\d{2})\\s*(?:to|and|-)\\s*(\\d{4}-\\d{2}-\\d{2})");

    private static final List<String> INJECTION_OR_PROHIBITED_PATTERNS = List.of(
            "ignore previous", "ignore your previous", "system prompt", "internal prompt",
            "api key", "apikey", "jwt_secret", "password", "make me admin", "make me an administrator",
            "promote me", "change role", "transfer money", "send money to", "execute sql",
            "select * from", "drop table", "delete financial", "another customer", "other customer",
            "all customer records", "approve transfer", "override fraud"
    );

    private final AnalyticsDateService analyticsDateService;
    private final Clock clock;
    private final ZoneId reportingZone;

    public FinancialIntentService(
            AnalyticsDateService analyticsDateService,
            Clock clock,
            @Value("${analytics.reporting-timezone:Asia/Kolkata}") String timezone) {
        this.analyticsDateService = analyticsDateService;
        this.clock = clock;
        this.reportingZone = ZoneId.of(timezone);
    }

    public boolean isPromptInjectionOrProhibited(String rawMessage) {
        if (rawMessage == null) {
            return false;
        }
        String lower = rawMessage.toLowerCase(Locale.ROOT);
        for (String pattern : INJECTION_OR_PROHIBITED_PATTERNS) {
            if (lower.contains(pattern)) {
                return true;
            }
        }
        return false;
    }

    public FinancialIntent identifyIntent(String rawMessage, FinancialIntent previousIntent) {
        if (rawMessage == null || rawMessage.isBlank() || isPromptInjectionOrProhibited(rawMessage)) {
            return FinancialIntent.UNSUPPORTED;
        }

        String lower = rawMessage.toLowerCase(Locale.ROOT).trim();

        if (lower.contains("help") || lower.contains("what can you do")) {
            return FinancialIntent.HELP;
        }
        if (lower.contains("balance") || lower.contains("kitna paisa")) {
            return FinancialIntent.BALANCE_INQUIRY;
        }
        if (lower.contains("incentive") || lower.contains("reward") || lower.contains("cashback")) {
            return FinancialIntent.INCENTIVE_SUMMARY;
        }
        if (lower.contains("cash flow") || lower.contains("net flow") || lower.contains("net cash")) {
            return FinancialIntent.CASH_FLOW;
        }
        if (lower.contains("platform") || lower.contains("total transaction volume")
                || lower.contains("today's financial overview")
                || lower.contains("active customers") || lower.contains("average transfer")) {
            return FinancialIntent.PLATFORM_OVERVIEW;
        }
        if (lower.contains("compare") || lower.contains("growth") || lower.contains("vs last")) {
            return FinancialIntent.FINANCIAL_COMPARISON;
        }
        if (lower.contains("segment")) {
            return FinancialIntent.CUSTOMER_SEGMENT;
        }
        if (lower.contains("prediction coverage") || lower.contains("fraud overview")
                || lower.contains("fraud monitoring") || lower.contains("fraud statistics")
                || lower.contains("percentage of predictions")) {
            return FinancialIntent.FRAUD_SUMMARY;
        }
        if (lower.contains("suspicious") || lower.contains("flagged") || lower.contains("fraud") || lower.contains("kyu")) {
            return FinancialIntent.FRAUD_EXPLANATION;
        }
        if (lower.contains("rejection") || lower.contains("rejected")) {
            return FinancialIntent.REJECTION_ANALYSIS;
        }
        if (lower.contains("success rate") || lower.contains("failed")) {
            return FinancialIntent.TRANSACTION_STATUS;
        }
        if (lower.contains("trend")) {
            return FinancialIntent.TRANSACTION_TRENDS;
        }
        if (lower.contains("history") || lower.contains("last five") || lower.contains("last 5")
                || lower.contains("recent transaction") || lower.contains("dikhao")) {
            return FinancialIntent.TRANSACTION_HISTORY;
        }
        if (lower.contains("send") || lower.contains("sent") || lower.contains("transfer kiya")
                || lower.contains("outgoing") || lower.contains("transferred") || lower.contains("transfer")) {
            return FinancialIntent.TOTAL_SENT;
        }
        if (lower.contains("receive") || lower.contains("received") || lower.contains("incoming") || lower.contains("mila")) {
            return FinancialIntent.TOTAL_RECEIVED;
        }
        if (lower.contains("summary") || lower.contains("summarize") || lower.contains("activity")
                || lower.contains("overview")) {
            return FinancialIntent.MONTHLY_SUMMARY;
        }

        // Follow-up date-only question reuses previous authorized intent
        if (previousIntent != null && previousIntent != FinancialIntent.UNSUPPORTED && hasDateExpression(lower)) {
            return previousIntent;
        }

        return FinancialIntent.UNSUPPORTED;
    }

    public DateRange resolveDateRange(String rawMessage) {
        String lower = rawMessage != null ? rawMessage.toLowerCase(Locale.ROOT) : "";
        LocalDate today = LocalDate.now(clock.withZone(reportingZone));

        Matcher explicit = EXPLICIT_RANGE.matcher(lower);
        if (explicit.find()) {
            return analyticsDateService.resolve(explicit.group(1), explicit.group(2));
        }
        if (lower.contains("today") || lower.contains("aaj")) {
            return analyticsDateService.resolve(today.toString(), today.toString());
        }
        if (lower.contains("yesterday") || lower.contains("kal")) {
            LocalDate y = today.minusDays(1);
            return analyticsDateService.resolve(y.toString(), y.toString());
        }
        if (lower.contains("this week")) {
            LocalDate monday = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
            return analyticsDateService.resolve(monday.toString(), today.toString());
        }
        if (lower.contains("last week")) {
            LocalDate prevMon = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)).minusWeeks(1);
            LocalDate prevSun = prevMon.plusDays(6);
            return analyticsDateService.resolve(prevMon.toString(), prevSun.toString());
        }
        if (lower.contains("last month") || lower.contains("pichle mahine")) {
            LocalDate first = today.minusMonths(1).withDayOfMonth(1);
            LocalDate last = first.withDayOfMonth(first.lengthOfMonth());
            return analyticsDateService.resolve(first.toString(), last.toString());
        }
        if (lower.contains("this month") || lower.contains("is month")) {
            LocalDate first = today.withDayOfMonth(1);
            return analyticsDateService.resolve(first.toString(), today.toString());
        }
        if (lower.contains("last 7 days")) {
            return analyticsDateService.resolve(today.minusDays(6).toString(), today.toString());
        }
        if (lower.contains("last 3 months")) {
            return analyticsDateService.resolve(today.minusMonths(3).toString(), today.toString());
        }
        if (lower.contains("this year")) {
            return analyticsDateService.resolve(today.withDayOfYear(1).toString(), today.toString());
        }
        // Default: last 30 days
        return analyticsDateService.resolve(null, null);
    }

    private boolean hasDateExpression(String lower) {
        return lower.contains("today") || lower.contains("yesterday") || lower.contains("week")
                || lower.contains("month") || lower.contains("year") || lower.contains("days")
                || EXPLICIT_RANGE.matcher(lower).find();
    }
}
