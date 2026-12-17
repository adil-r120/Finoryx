package com.jpmc.midascore.reporting.dto;

import java.time.LocalDate;

public record CalendarExport(
        int dateKey,
        LocalDate date,
        int day,
        String dayName,
        int dayOfWeek,
        int weekNumber,
        int monthNumber,
        String monthName,
        String quarter,
        int year,
        String yearMonth,
        int yearMonthSort,
        boolean isWeekend,
        String financialYear,
        String financialQuarter
) {
}
