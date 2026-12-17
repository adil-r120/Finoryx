package com.jpmc.midascore.controller;

import com.jpmc.midascore.component.AnalyticsDemoDataSeeder;
import com.jpmc.midascore.component.DatabaseConduit;
import com.jpmc.midascore.entity.AppUser;
import com.jpmc.midascore.entity.UserRecord;
import com.jpmc.midascore.entity.UserRole;
import com.jpmc.midascore.repository.AppUserRepository;
import com.jpmc.midascore.repository.FraudPredictionRepository;
import com.jpmc.midascore.repository.TransactionAuditRepository;
import com.jpmc.midascore.repository.TransactionRepository;
import com.jpmc.midascore.repository.UserRepository;
import com.jpmc.midascore.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AnalyticsControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private DatabaseConduit databaseConduit;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TransactionRepository transactionRepository;

    @Autowired
    private TransactionAuditRepository transactionAuditRepository;

    @Autowired
    private FraudPredictionRepository fraudPredictionRepository;

    @Autowired
    private Clock clock;

    @Autowired
    private AppUserRepository appUserRepository;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private UserRecord alice;
    private String adminBearer;

    @BeforeEach
    void setUp() {
        fraudPredictionRepository.deleteAll();
        transactionRepository.deleteAll();
        transactionAuditRepository.deleteAll();
        appUserRepository.deleteAll();
        userRepository.deleteAll();
        alice = databaseConduit.save(new UserRecord("alice", new BigDecimal("500.00")));
        AppUser admin = appUserRepository.save(new AppUser(
                "analytics_admin", "analytics_admin@example.com",
                passwordEncoder.encode("AdminPass123!"), UserRole.ADMIN, true, null, Instant.now()));
        adminBearer = "Bearer " + jwtService.generateToken(admin);
    }

    @Test
    void allAnalyticsEndpoints_returnValidJsonAndExpectedStatusCodes() throws Exception {
        mockMvc.perform(get("/api/analytics/overview").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalAccounts").value(1));

        mockMvc.perform(get("/api/analytics/transactions/trends").header("Authorization", adminBearer).param("interval", "DAILY"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.interval").value("DAILY"));

        mockMvc.perform(get("/api/analytics/transactions/status").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalAttempts").value(0));

        mockMvc.perform(get("/api/analytics/transactions/rejection-reasons").header("Authorization", adminBearer))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/analytics/customers/" + alice.getId() + "/profile").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.customerId").value(alice.getId()));

        mockMvc.perform(get("/api/analytics/customers/99999/profile").header("Authorization", adminBearer))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/analytics/customers/" + alice.getId() + "/cash-flow").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cashFlow").isArray());

        mockMvc.perform(get("/api/analytics/customers/segments").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.segments.length()").value(5));

        mockMvc.perform(get("/api/analytics/customers/top").header("Authorization", adminBearer).param("limit", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.customers").isArray());

        mockMvc.perform(get("/api/analytics/fraud/overview").header("Authorization", adminBearer))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/analytics/fraud/trends").header("Authorization", adminBearer))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/analytics/fraud/risk-distribution").header("Authorization", adminBearer))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/analytics/comparison").header("Authorization", adminBearer))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/analytics/overview").header("Authorization", adminBearer).param("startDate", "2026-05-10").param("endDate", "2026-05-01"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("INVALID_TRANSACTION"));
    }

    @Test
    void analyticsDemoSeeder_isIdempotentAndPopulatesSyntheticData() {
        fraudPredictionRepository.deleteAll();
        transactionRepository.deleteAll();
        transactionAuditRepository.deleteAll();
        userRepository.deleteAll();

        AnalyticsDemoDataSeeder seeder = new AnalyticsDemoDataSeeder(
                userRepository, transactionRepository, transactionAuditRepository, fraudPredictionRepository, clock);

        seeder.seedDemoData();
        long usersFirst = userRepository.count();
        long txFirst = transactionRepository.count();
        assertEquals(50, usersFirst);
        assertTrue(txFirst > 500);

        // Repeat execution must not duplicate accounts or transactions
        seeder.seedDemoData();
        assertEquals(usersFirst, userRepository.count());
        assertEquals(txFirst, transactionRepository.count());
    }

    @Test
    void phase82Endpoints_enforceRbacAndReturnValidJson() throws Exception {
        AppUser analyst = appUserRepository.save(new AppUser(
                "analytics_analyst", "analytics_analyst@example.com",
                passwordEncoder.encode("AnalystPass123!"), UserRole.ANALYST, true, null, Instant.now()));
        AppUser customer = appUserRepository.save(new AppUser(
                "analytics_customer", "analytics_customer@example.com",
                passwordEncoder.encode("CustPass123!"), UserRole.CUSTOMER, true, alice.getId(), Instant.now()));
        String analystBearer = "Bearer " + jwtService.generateToken(analyst);
        String customerBearer = "Bearer " + jwtService.generateToken(customer);

        String[] endpoints = {
                "/api/analytics/business-overview",
                "/api/analytics/transaction-patterns",
                "/api/analytics/customer-insights",
                "/api/analytics/model-performance",
                "/api/analytics/business-insights"
        };

        for (String ep : endpoints) {
            mockMvc.perform(get(ep))
                    .andExpect(status().isUnauthorized());
            mockMvc.perform(get(ep).header("Authorization", customerBearer))
                    .andExpect(status().isForbidden());
            mockMvc.perform(get(ep).header("Authorization", analystBearer))
                    .andExpect(status().isOk());
            mockMvc.perform(get(ep).header("Authorization", adminBearer))
                    .andExpect(status().isOk());
        }
    }
}
