package com.jpmc.midascore.service;

import com.jpmc.midascore.exception.InvalidTransactionException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.*;
import java.time.format.DateTimeParseException;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.List;

/**
 * Resolves and validates reporting date ranges, timezones, and chronological buckets.
 */
@Service
public class AnalyticsDateService {

    public enum TrendInterval {
        DAILY, WEEKLY, MONTHLY
    }

    public record DateRange(LocalDate startDate, LocalDate endDate, Instant startUtc, Instant endUtc, ZoneId zoneId) {
    }

    private final Clock clock;
    private final ZoneId reportingZone;
    private final int defaultRangeDays;
    private final int maxRangeDays;

    public AnalyticsDateService(
            Clock clock,
            @Value("${analytics.reporting-timezone:Asia/Kolkata}") String timezone,
            @Value("${analytics.default-range-days:30}") int defaultRangeDays,
            @Value("${analytics.max-range-days:366}") int maxRangeDays) {
        this.clock = clock;
        this.reportingZone = ZoneId.of(timezone);
        this.defaultRangeDays = defaultRangeDays;
        this.maxRangeDays = maxRangeDays;
    }

    public DateRange resolve(String startDateParam, String endDateParam) {
        return resolve(startDateParam, endDateParam, null);
    }

    public DateRange resolve(String startDateParam, String endDateParam, String presetParam) {
        LocalDate today = LocalDate.now(clock.withZone(reportingZone));
        LocalDate start;
        LocalDate end;

        if (presetParam != null && !presetParam.isBlank() && !"CUSTOM".equalsIgnoreCase(presetParam.trim())) {
            String preset = presetParam.trim().toUpperCase();
            switch (preset) {
                case "TODAY" -> {
                    start = today;
                    end = today;
                }
                case "YESTERDAY" -> {
                    start = today.minusDays(1);
                    end = today.minusDays(1);
                }
                case "LAST_7_DAYS" -> {
                    end = today;
                    start = today.minusDays(6);
                }
                case "LAST_30_DAYS" -> {
                    end = today;
                    start = today.minusDays(29);
                }
                case "LAST_90_DAYS" -> {
                    end = today;
                    start = today.minusDays(89);
                }
                case "CURRENT_MONTH" -> {
                    start = today.withDayOfMonth(1);
                    end = today;
                }
                case "PREVIOUS_MONTH" -> {
                    LocalDate firstOfPrevMonth = today.minusMonths(1).withDayOfMonth(1);
                    start = firstOfPrevMonth;
                    end = firstOfPrevMonth.withDayOfMonth(firstOfPrevMonth.lengthOfMonth());
                }
                default -> throw new InvalidTransactionException(
                        "Unsupported preset '" + presetParam + "'. Allowed: TODAY, YESTERDAY, LAST_7_DAYS, LAST_30_DAYS, LAST_90_DAYS, CURRENT_MONTH, PREVIOUS_MONTH, CUSTOM.");
            }
        } else {
            end = (endDateParam != null && !endDateParam.isBlank()) ? parseDate(endDateParam, "endDate") : today;
            start = (startDateParam != null && !startDateParam.isBlank())
                    ? parseDate(startDateParam, "startDate")
                    : end.minusDays(defaultRangeDays - 1L);
        }

        if (end.isAfter(today)) {
            throw new InvalidTransactionException("endDate cannot be in the future.");
        }
        if (start.isAfter(end)) {
            throw new InvalidTransactionException("startDate cannot be after endDate.");
        }
        long days = java.time.temporal.ChronoUnit.DAYS.between(start, end) + 1;
        if (days > maxRangeDays) {
            throw new InvalidTransactionException("Date range exceeds maximum supported window of " + maxRangeDays + " days.");
        }

        Instant startUtc = start.atStartOfDay(reportingZone).toInstant();
        Instant endUtc = end.plusDays(1).atStartOfDay(reportingZone).toInstant();
        return new DateRange(start, end, startUtc, endUtc, reportingZone);
    }

    public TrendInterval parseInterval(String intervalParam) {
        if (intervalParam == null || intervalParam.isBlank()) {
            return TrendInterval.DAILY;
        }
        try {
            return TrendInterval.valueOf(intervalParam.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new InvalidTransactionException("Unsupported interval '" + intervalParam + "'. Allowed: DAILY, WEEKLY, MONTHLY.");
        }
    }

    public LocalDate bucketStart(Instant timestamp, TrendInterval interval, ZoneId zone) {
        LocalDate localDate = timestamp.atZone(zone).toLocalDate();
        return switch (interval) {
            case DAILY -> localDate;
            case WEEKLY -> localDate.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
            case MONTHLY -> localDate.withDayOfMonth(1);
        };
    }

    public List<LocalDate> enumerateBuckets(LocalDate startDate, LocalDate endDate, TrendInterval interval) {
        List<LocalDate> buckets = new ArrayList<>();
        LocalDate cursor = switch (interval) {
            case DAILY -> startDate;
            case WEEKLY -> startDate.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
            case MONTHLY -> startDate.withDayOfMonth(1);
        };
        LocalDate lastBucket = switch (interval) {
            case DAILY -> endDate;
            case WEEKLY -> endDate.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
            case MONTHLY -> endDate.withDayOfMonth(1);
        };

        while (!cursor.isAfter(lastBucket)) {
            buckets.add(cursor);
            cursor = switch (interval) {
                case DAILY -> cursor.plusDays(1);
                case WEEKLY -> cursor.plusWeeks(1);
                case MONTHLY -> cursor.plusMonths(1);
            };
        }
        return buckets;
    }

    private LocalDate parseDate(String raw, String fieldName) {
        try {
            return LocalDate.parse(raw.trim());
        } catch (DateTimeParseException e) {
            throw new InvalidTransactionException("Invalid " + fieldName + " format '" + raw + "'. Expected YYYY-MM-DD.");
        }
    }
}
