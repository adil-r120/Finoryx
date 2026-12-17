package com.jpmc.midascore.reporting;

import com.jpmc.midascore.entity.TransactionAuditRecord;
import com.jpmc.midascore.entity.TransactionRecord;
import com.jpmc.midascore.entity.TransactionStatus;
import com.jpmc.midascore.entity.UserRecord;
import com.jpmc.midascore.reporting.dto.CalendarExport;
import com.jpmc.midascore.reporting.dto.ModelPerformanceExport;
import com.jpmc.midascore.repository.FraudPredictionRepository;
import com.jpmc.midascore.repository.TransactionAuditRepository;
import com.jpmc.midascore.repository.TransactionRepository;
import com.jpmc.midascore.repository.UserRepository;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ReportingDataServiceTest {

    @Test
    void convertsUtcMidnightToAsiaKolkataDateAndCategorizesAmountsAndSegments() throws Exception {
        UserRepository userRepo = mock(UserRepository.class);
        TransactionRepository txRepo = mock(TransactionRepository.class);
        TransactionAuditRepository auditRepo = mock(TransactionAuditRepository.class);
        FraudPredictionRepository fpRepo = mock(FraudPredictionRepository.class);

        UserRecord u1 = new UserRecord("acct-1", new BigDecimal("5000.00"));
        UserRecord u2 = new UserRecord("acct-2", new BigDecimal("3000.00"));
        UserRecord u3 = new UserRecord("acct-3", new BigDecimal("1000.00"));
        setId(u1, 1L);
        setId(u2, 2L);
        setId(u3, 3L);

        // 19:00 UTC on Dec 16 = 00:30 IST on Dec 17
        Instant utcTs = Instant.parse("2026-12-16T19:00:00Z");
        TransactionRecord tx = new TransactionRecord(
                "tx-ist-1", null, null, u1, u2,
                new BigDecimal("12500.50"), new BigDecimal("125.00"),
                TransactionStatus.SUCCESS, utcTs, utcTs, null);
        setId(tx, 10L);

        TransactionAuditRecord rej = new TransactionAuditRecord(
                "tx-rej-1", 1L, 99L, new BigDecimal("-50.00"),
                TransactionStatus.REJECTED, "Transaction amount must be greater than zero.", utcTs);
        setId(rej, 20L);

        when(userRepo.findAll()).thenReturn(List.of(u1, u2, u3));
        when(txRepo.findAll()).thenReturn(List.of(tx));
        when(auditRepo.findAll()).thenReturn(List.of(rej));
        when(fpRepo.findAll()).thenReturn(List.of());

        ReportingConfig config = new ReportingConfig(false, "power-bi/data", "power-bi/validation", "Asia/Kolkata", 30);
        Clock fixedClock = Clock.fixed(Instant.parse("2026-12-17T10:00:00Z"), ZoneOffset.UTC);
        ReportingDataService service = new ReportingDataService(userRepo, txRepo, auditRepo, fpRepo, config, fixedClock);

        ReportingDataService.ReportingSnapshot snap = service.extractSnapshot();

        assertThat(snap.transactions()).hasSize(1);
        assertThat(snap.transactions().get(0).transactionDate()).isEqualTo(LocalDate.of(2026, 12, 17));
        assertThat(snap.transactions().get(0).transactionTime()).isEqualTo("00:30:00");
        assertThat(snap.transactions().get(0).amountCategory()).isEqualTo("LARGE");
        assertThat(snap.transactions().get(0).recipientCredit()).isEqualByComparingTo("12625.50");

        // Negative attempted amount preserved for rejection analysis
        assertThat(snap.transactionAttempts()).hasSize(2);
        assertThat(snap.transactionAttempts().stream()
                .filter(a -> "REJECTED".equals(a.status()))
                .findFirst().orElseThrow().attemptedAmount()).isEqualByComparingTo("-50.00");

        // Zero-activity customer u3 included as INSUFFICIENT_DATA
        assertThat(snap.customerSummaries()).hasSize(3);
        assertThat(snap.customerSummaries().get(2).customerSegment()).isEqualTo("INSUFFICIENT_DATA");
        assertThat(snap.customerSummaries().get(2).averageSentAmount()).isNull();
    }

    @Test
    void buildsContinuousCalendarWithIndianFinancialYearBoundariesAndVerifiedModelMetrics() {
        ReportingConfig config = new ReportingConfig(false, "power-bi/data", "power-bi/validation", "Asia/Kolkata", 30);
        ReportingDataService service = new ReportingDataService(
                mock(UserRepository.class), mock(TransactionRepository.class),
                mock(TransactionAuditRepository.class), mock(FraudPredictionRepository.class),
                config, Clock.systemUTC());

        List<CalendarExport> cal = service.buildCalendar(LocalDate.of(2026, 3, 30), LocalDate.of(2026, 4, 2));
        assertThat(cal).hasSize(4);
        assertThat(cal.get(1).financialYear()).isEqualTo("FY 2025-26");
        assertThat(cal.get(1).financialQuarter()).isEqualTo("Q4");
        assertThat(cal.get(2).financialYear()).isEqualTo("FY 2026-27");
        assertThat(cal.get(2).financialQuarter()).isEqualTo("Q1");

        List<ModelPerformanceExport> models = service.buildVerifiedModelPerformance();
        assertThat(models).hasSize(10);
        assertThat(models).anySatisfy(m -> {
            assertThat(m.modelVersion()).isEqualTo("1.1.0");
            assertThat(m.evaluationSplit()).isEqualTo("TEST");
            assertThat(m.transactionCategory()).isEqualTo("ALL");
            assertThat(m.trueNegative()).isEqualTo(913196L);
            assertThat(m.falsePositive()).isEqualTo(1415L);
            assertThat(m.truePositive()).isEqualTo(1533L);
        });
    }

    private static void setId(Object target, Long id) throws Exception {
        Field f = target.getClass().getDeclaredField("id");
        f.setAccessible(true);
        f.set(target, id);
    }
}
