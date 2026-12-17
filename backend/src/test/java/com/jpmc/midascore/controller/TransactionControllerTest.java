package com.jpmc.midascore.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jpmc.midascore.component.DatabaseConduit;
import com.jpmc.midascore.dto.TransactionRequest;
import com.jpmc.midascore.entity.AppUser;
import com.jpmc.midascore.entity.UserRecord;
import com.jpmc.midascore.entity.UserRole;
import com.jpmc.midascore.repository.AppUserRepository;
import com.jpmc.midascore.repository.TransactionAuditRepository;
import com.jpmc.midascore.repository.TransactionRepository;
import com.jpmc.midascore.repository.UserRepository;
import com.jpmc.midascore.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.Instant;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class TransactionControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private DatabaseConduit databaseConduit;

    @Autowired
    private TransactionRepository transactionRepository;

    @Autowired
    private TransactionAuditRepository transactionAuditRepository;

    @Autowired
    private UserRepository userRepository;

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
        transactionRepository.deleteAll();
        transactionAuditRepository.deleteAll();
        appUserRepository.deleteAll();
        userRepository.deleteAll();
        alice = databaseConduit.save(new UserRecord("alice", new BigDecimal("500.00")));
        bob = databaseConduit.save(new UserRecord("bob", new BigDecimal("100.00")));
        AppUser admin = appUserRepository.save(new AppUser(
                "tx_ctrl_admin", "tx_ctrl_admin@example.com",
                passwordEncoder.encode("AdminPass123!"), UserRole.ADMIN, true, null, Instant.now()));
        adminBearer = "Bearer " + jwtService.generateToken(admin);
    }

    @Test
    void submitTransaction_successAndIdempotentReplayAndConflict() throws Exception {
        TransactionRequest req = new TransactionRequest(alice.getId(), bob.getId(), new BigDecimal("100.00"));
        String json = objectMapper.writeValueAsString(req);

        mockMvc.perform(post("/api/transactions")
                        .header("Authorization", adminBearer)
                        .header("Idempotency-Key", "idem-100")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.status").value("SUCCESS"))
                .andExpect(jsonPath("$.senderNewBalance").value(400.00))
                .andExpect(jsonPath("$.recipientNewBalance").value(200.00));

        // Same key + same payload -> idempotent replay without second deduction
        mockMvc.perform(post("/api/transactions")
                        .header("Authorization", adminBearer)
                        .header("Idempotency-Key", "idem-100")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.senderNewBalance").value(400.00));

        // Same key + different payload -> 409 Conflict
        TransactionRequest differentReq = new TransactionRequest(alice.getId(), bob.getId(), new BigDecimal("50.00"));
        mockMvc.perform(post("/api/transactions")
                        .header("Authorization", adminBearer)
                        .header("Idempotency-Key", "idem-100")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(differentReq)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("DUPLICATE_TRANSACTION"));
    }

    @Test
    void submitTransaction_validationErrorsReturnConsistentJson() throws Exception {
        mockMvc.perform(post("/api/transactions")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new TransactionRequest(alice.getId(), bob.getId(), new BigDecimal("-10.00")))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("INVALID_TRANSACTION"));

        mockMvc.perform(post("/api/transactions")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new TransactionRequest(9999L, bob.getId(), new BigDecimal("10.00")))))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("ACCOUNT_NOT_FOUND"));

        mockMvc.perform(post("/api/transactions")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new TransactionRequest(alice.getId(), bob.getId(), new BigDecimal("900.00")))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("INSUFFICIENT_BALANCE"));

        mockMvc.perform(get("/api/transactions/attempts?status=REJECTED")
                        .header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)));
    }

    @Test
    void getBalance_existingAndUnknownUsers() throws Exception {
        mockMvc.perform(get("/balance").header("Authorization", adminBearer).param("userId", alice.getId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amount").value(500.0));

        mockMvc.perform(get("/balance").header("Authorization", adminBearer).param("userId", "99999"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amount").value(0.0));
    }

    @Test
    void getTransactionHistory_reverseChronologicalAndPagination() throws Exception {
        mockMvc.perform(post("/api/transactions")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new TransactionRequest(alice.getId(), bob.getId(), new BigDecimal("10.00")))))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/transactions")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new TransactionRequest(alice.getId(), bob.getId(), new BigDecimal("20.00")))))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/transactions/history").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].amount").value(20.0))
                .andExpect(jsonPath("$[1].amount").value(10.0));

        mockMvc.perform(get("/api/transactions/history").header("Authorization", adminBearer).param("page", "0").param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].amount").value(20.0));
    }

    @Test
    void seedAccounts_populatesElevenAccountsWhenEmptyAndSkipsWhenPopulated() throws Exception {
        // Already populated in setUp()
        mockMvc.perform(post("/api/users/seed").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.seeded").value(false));

        // Empty DB -> seeds 11 baseline accounts
        transactionRepository.deleteAll();
        transactionAuditRepository.deleteAll();
        userRepository.deleteAll();

        mockMvc.perform(post("/api/users/seed").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.seeded").value(true))
                .andExpect(jsonPath("$.users", hasSize(11)));

        mockMvc.perform(get("/api/users").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(11)));
    }

    @Test
    void submitTransaction_emptyBody_returns400() throws Exception {
        mockMvc.perform(post("/api/transactions")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("INVALID_TRANSACTION"));
    }
}
