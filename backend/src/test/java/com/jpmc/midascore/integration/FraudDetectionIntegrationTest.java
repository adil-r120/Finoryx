package com.jpmc.midascore.integration;

import com.jpmc.midascore.client.FraudDetectionClient;
import com.jpmc.midascore.component.DatabaseConduit;
import com.jpmc.midascore.dto.FraudPredictionRequest;
import com.jpmc.midascore.dto.FraudPredictionResponse;
import com.jpmc.midascore.entity.AppUser;
import com.jpmc.midascore.entity.FraudPrediction;
import com.jpmc.midascore.entity.FraudPredictionStatus;
import com.jpmc.midascore.entity.UserRecord;
import com.jpmc.midascore.entity.UserRole;
import com.jpmc.midascore.repository.AppUserRepository;
import com.jpmc.midascore.repository.FraudPredictionRepository;
import com.jpmc.midascore.repository.TransactionAuditRepository;
import com.jpmc.midascore.repository.TransactionRepository;
import com.jpmc.midascore.repository.UserRepository;
import com.jpmc.midascore.security.JwtService;
import com.jpmc.midascore.service.FraudDetectionService;
import com.jpmc.midascore.service.TransactionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class FraudDetectionIntegrationTest {

    @Autowired
    private TransactionService transactionService;

    @Autowired
    private DatabaseConduit databaseConduit;

    @Autowired
    private FraudPredictionRepository fraudPredictionRepository;

    @Autowired
    private TransactionRepository transactionRepository;

    @Autowired
    private TransactionAuditRepository transactionAuditRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AppUserRepository appUserRepository;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private UserRecord alice;
    private UserRecord bob;
    private String adminBearer;

    @BeforeEach
    void setUp() {
        fraudPredictionRepository.deleteAll();
        transactionRepository.deleteAll();
        transactionAuditRepository.deleteAll();
        appUserRepository.deleteAll();
        userRepository.deleteAll();
        alice = databaseConduit.save(new UserRecord("alice", new BigDecimal("1000.00")));
        bob = databaseConduit.save(new UserRecord("bob", new BigDecimal("100.00")));
        AppUser admin = appUserRepository.save(new AppUser(
                "fraud_admin", "fraud_admin@example.com",
                passwordEncoder.encode("AdminPass123!"), UserRole.ADMIN, true, null, Instant.now()));
        adminBearer = "Bearer " + jwtService.generateToken(admin);
    }

    @Test
    void disabledFraudDetection_recordsNotEvaluatedAndSettlesNormally() {
        var settled = transactionService.processRestTransaction(
                alice.getId(), bob.getId(), new BigDecimal("50.00"), "tx-fraud-disabled-1", null);

        Optional<FraudPrediction> saved = fraudPredictionRepository.findByTransactionId(settled.getTransactionId());
        assertTrue(saved.isPresent());
        assertEquals(FraudPredictionStatus.NOT_EVALUATED, saved.get().getPredictionStatus());
        assertNull(saved.get().getRiskScore());
        assertFalse(saved.get().isSuspicious());
    }

    @Test
    void enabledFraudDetection_recordsSuspiciousPredictionAndDuplicateIsPrevented() {
        FraudDetectionClient stubClient = new FraudDetectionClient(new RestTemplateBuilder(), "http://127.0.0.1:8000", 1000, 2000) {
            @Override
            public Optional<FraudPredictionResponse> predict(FraudPredictionRequest request) {
                return Optional.of(new FraudPredictionResponse(0.85, "HIGH", true, "1.0.0", List.of("High amount")));
            }
        };
        FraudDetectionService enabledService = new FraudDetectionService(stubClient, fraudPredictionRepository, true);

        FraudPrediction p1 = enabledService.evaluateOutsideTransaction("tx-susp-1", new BigDecimal("50000.00"), Instant.now());
        enabledService.savePredictionIfAbsent(p1);
        enabledService.savePredictionIfAbsent(p1); // duplicate ignored

        assertEquals(1, fraudPredictionRepository.count());
        assertEquals(1, fraudPredictionRepository.countBySuspiciousTrue());
    }

    @Test
    void enabledFraudDetection_whenUnavailable_doesNotFabricateZeroScore() {
        FraudDetectionClient downClient = new FraudDetectionClient(new RestTemplateBuilder(), "http://127.0.0.1:8000", 1000, 2000) {
            @Override
            public Optional<FraudPredictionResponse> predict(FraudPredictionRequest request) {
                return Optional.empty();
            }
        };
        FraudDetectionService enabledService = new FraudDetectionService(downClient, fraudPredictionRepository, true);

        FraudPrediction p = enabledService.evaluateOutsideTransaction("tx-down-1", new BigDecimal("100.00"), Instant.now());
        enabledService.savePredictionIfAbsent(p);

        FraudPrediction saved = fraudPredictionRepository.findByTransactionId("tx-down-1").orElseThrow();
        assertEquals(FraudPredictionStatus.UNAVAILABLE, saved.getPredictionStatus());
        assertNull(saved.getRiskScore());
        assertFalse(saved.isSuspicious());
    }

    @Test
    void fraudController_paginationAlertsAndSummaryEndpointsWork() throws Exception {
        fraudPredictionRepository.save(new FraudPrediction(
                "tx-api-1", 0.12, "LOW", false, FraudPredictionStatus.COMPLETED, "1.0.0", Instant.now()));
        fraudPredictionRepository.save(new FraudPrediction(
                "tx-api-2", 0.91, "HIGH", true, FraudPredictionStatus.COMPLETED, "1.0.0", Instant.now()));

        mockMvc.perform(get("/api/fraud/summary").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalPredictions").value(2))
                .andExpect(jsonPath("$.suspiciousAlerts").value(1));

        mockMvc.perform(get("/api/fraud/alerts").header("Authorization", adminBearer).param("page", "0").param("size", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.content[0].transactionId").value("tx-api-2"));

        mockMvc.perform(get("/api/fraud/predictions").header("Authorization", adminBearer).param("riskLevel", "LOW"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1));

        mockMvc.perform(get("/api/fraud/transactions/tx-api-2").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.suspicious").value(true));
    }
}
