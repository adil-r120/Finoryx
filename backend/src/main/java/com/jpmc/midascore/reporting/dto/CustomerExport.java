package com.jpmc.midascore.reporting.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CustomerExport(
        Long customerId,
        String customerReference,
        BigDecimal currentBalance,
        LocalDate snapshotDate
) {
}
