package com.jpmc.midascore.component;

import com.jpmc.midascore.entity.AppUser;
import com.jpmc.midascore.entity.UserRecord;
import com.jpmc.midascore.entity.UserRole;
import com.jpmc.midascore.repository.AppUserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;

/**
 * Seeds development-only synthetic authentication identities when security.demo.enabled=true.
 * Passwords must be provided via environment variables; never hardcoded.
 */
@Component
@ConditionalOnProperty(name = "security.demo.enabled", havingValue = "true")
public class SecurityDemoDataSeeder implements CommandLineRunner {
    private static final Logger logger = LoggerFactory.getLogger(SecurityDemoDataSeeder.class);

    private final AppUserRepository appUserRepository;
    private final DatabaseConduit databaseConduit;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;
    private final String adminPassword;
    private final String analystPassword;
    private final String customerPassword;

    public SecurityDemoDataSeeder(
            AppUserRepository appUserRepository,
            DatabaseConduit databaseConduit,
            PasswordEncoder passwordEncoder,
            Clock clock,
            @Value("${security.demo.admin-password:}") String adminPassword,
            @Value("${security.demo.analyst-password:}") String analystPassword,
            @Value("${security.demo.customer-password:}") String customerPassword) {
        this.appUserRepository = appUserRepository;
        this.databaseConduit = databaseConduit;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
        this.adminPassword = adminPassword;
        this.analystPassword = analystPassword;
        this.customerPassword = customerPassword;
    }

    @Override
    @Transactional
    public void run(String... args) {
        seedDemoIdentities();
    }

    public void seedDemoIdentities() {
        Instant now = Instant.now(clock);
        createIfMissing("demo_admin", "demo_admin@example.com", adminPassword, UserRole.ADMIN, false, now);
        createIfMissing("demo_analyst", "demo_analyst@example.com", analystPassword, UserRole.ANALYST, false, now);
        createIfMissing("demo_customer_01", "demo_customer_01@example.com", customerPassword, UserRole.CUSTOMER, true, now);
        createIfMissing("demo_customer_02", "demo_customer_02@example.com", customerPassword, UserRole.CUSTOMER, true, now);
    }

    private void createIfMissing(
            String username,
            String email,
            String rawPassword,
            UserRole role,
            boolean linkFinancialAccount,
            Instant now) {
        if (appUserRepository.existsByUsernameIgnoreCase(username)) {
            return;
        }
        if (rawPassword == null || rawPassword.isBlank()) {
            logger.warn("Skipping demo user '{}' because environment password is not configured.", username);
            return;
        }

        Long accountId = null;
        if (linkFinancialAccount) {
            UserRecord account = databaseConduit.save(new UserRecord(username, new BigDecimal("2500.00")));
            accountId = account.getId();
        }

        appUserRepository.save(new AppUser(
                username,
                email,
                passwordEncoder.encode(rawPassword),
                role,
                true,
                accountId,
                now
        ));
        logger.info("Initialized development demo identity '{}' with role {}", username, role);
    }
}
