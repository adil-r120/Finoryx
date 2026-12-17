package com.jpmc.midascore.component;

import com.jpmc.midascore.entity.*;
import com.jpmc.midascore.repository.FraudPredictionRepository;
import com.jpmc.midascore.repository.TransactionAuditRepository;
import com.jpmc.midascore.repository.TransactionRepository;
import com.jpmc.midascore.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/**
 * Isolated deterministic analytics demonstration data generator.
 * Activated ONLY when the 'analytics-demo' Spring profile is explicitly enabled.
 */
@Component
@Profile("analytics-demo")
public class AnalyticsDemoDataSeeder implements CommandLineRunner {
    private static final Logger logger = LoggerFactory.getLogger(AnalyticsDemoDataSeeder.class);

    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;
    private final TransactionAuditRepository transactionAuditRepository;
    private final FraudPredictionRepository fraudPredictionRepository;
    private final Clock clock;

    public AnalyticsDemoDataSeeder(
            UserRepository userRepository,
            TransactionRepository transactionRepository,
            TransactionAuditRepository transactionAuditRepository,
            FraudPredictionRepository fraudPredictionRepository,
            Clock clock) {
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
        this.transactionAuditRepository = transactionAuditRepository;
        this.fraudPredictionRepository = fraudPredictionRepository;
        this.clock = clock;
    }

    @Override
    @Transactional
    public void run(String... args) {
        seedDemoData();
    }

    @Transactional
    public void seedDemoData() {
        if (userRepository.count() > 0) {
            logger.info("Analytics demo data already present; skipping idempotent seed.");
            return;
        }

        Random random = new Random(42L);
        List<UserRecord> accounts = new ArrayList<>();
        for (int i = 1; i <= 50; i++) {
            BigDecimal initialBalance = BigDecimal.valueOf(5000 + random.nextInt(45000)).setScale(2, RoundingMode.HALF_UP);
            accounts.add(userRepository.save(new UserRecord(String.format("demo-acct-%02d", i), initialBalance)));
        }

        Instant now = Instant.now(clock);
        String[] rejectionReasons = {
                "Insufficient account balance.",
                "Transaction amount must be greater than zero.",
                "Sender and recipient cannot be the same.",
                "Recipient account not found."
        };

        int successCount = 0;
        int auditCount = 0;

        for (int i = 1; i <= 1000; i++) {
            long daysAgo = random.nextInt(90);
            long secondsOffset = random.nextInt(86400);
            Instant ts = now.minus(daysAgo, ChronoUnit.DAYS).minusSeconds(secondsOffset);
            String txId = String.format("demo-tx-%04d", i);

            int roll = random.nextInt(100);
            if (roll < 85) {
                int senderIdx = random.nextInt(accounts.size());
                int recipientIdx = random.nextInt(accounts.size());
                if (senderIdx == recipientIdx) {
                    recipientIdx = (senderIdx + 1) % accounts.size();
                }
                UserRecord sender = accounts.get(senderIdx);
                UserRecord recipient = accounts.get(recipientIdx);

                BigDecimal maxSend = sender.getBalance().multiply(new BigDecimal("0.20")).setScale(2, RoundingMode.DOWN);
                if (maxSend.compareTo(new BigDecimal("10.00")) < 0) {
                    transactionAuditRepository.save(new TransactionAuditRecord(
                            txId, sender.getId(), recipient.getId(), new BigDecimal("500.00"),
                            TransactionStatus.REJECTED, "Insufficient account balance.", ts));
                    auditCount++;
                    continue;
                }

                BigDecimal amount = BigDecimal.valueOf(10.0 + random.nextDouble() * Math.min(2000.0, maxSend.doubleValue()))
                        .setScale(2, RoundingMode.HALF_UP);
                BigDecimal incentive = amount.multiply(new BigDecimal("0.01")).setScale(2, RoundingMode.HALF_UP);

                sender.setBalance(sender.getBalance().subtract(amount));
                recipient.setBalance(recipient.getBalance().add(amount).add(incentive));
                accounts.set(senderIdx, userRepository.save(sender));
                accounts.set(recipientIdx, userRepository.save(recipient));

                transactionRepository.save(new TransactionRecord(
                        txId, null, null, sender, recipient, amount, incentive,
                        TransactionStatus.SUCCESS, ts, ts.plusMillis(120), null));
                successCount++;

                // Clearly marked synthetic fraud prediction fixture
                int predRoll = random.nextInt(100);
                if (predRoll < 80) {
                    double score = Math.round((0.05 + random.nextDouble() * 0.94) * 10000.0) / 10000.0;
                    boolean suspicious = score >= 0.95;
                    String level = score >= 0.70 ? "HIGH" : (score >= 0.40 ? "MEDIUM" : "LOW");
                    fraudPredictionRepository.save(new FraudPrediction(
                            txId, score, level, suspicious, FraudPredictionStatus.COMPLETED, "synthetic-demo-fixture", ts));
                } else if (predRoll < 90) {
                    fraudPredictionRepository.save(new FraudPrediction(
                            txId, null, "UNKNOWN", false, FraudPredictionStatus.UNAVAILABLE, "synthetic-demo-fixture", ts));
                } else {
                    fraudPredictionRepository.save(new FraudPrediction(
                            txId, null, "NOT_EVALUATED", false, FraudPredictionStatus.NOT_EVALUATED, null, ts));
                }
            } else if (roll < 96) {
                String reason = rejectionReasons[random.nextInt(rejectionReasons.length)];
                transactionAuditRepository.save(new TransactionAuditRecord(
                        txId, 1L + random.nextInt(50), 1L + random.nextInt(50),
                        new BigDecimal("250.00"), TransactionStatus.REJECTED, reason, ts));
                auditCount++;
            } else {
                transactionAuditRepository.save(new TransactionAuditRecord(
                        txId, 1L + random.nextInt(50), 1L + random.nextInt(50),
                        new BigDecimal("300.00"), TransactionStatus.FAILED, "Simulated transient failure.", ts));
                auditCount++;
            }
        }

        logger.info("Seeded analytics demo data: {} accounts, {} successful txs, {} audit attempts.",
                accounts.size(), successCount, auditCount);
    }
}
