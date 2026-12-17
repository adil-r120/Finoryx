package com.jpmc.midascore.security;

import com.jpmc.midascore.component.DatabaseConduit;
import com.jpmc.midascore.entity.AppUser;
import com.jpmc.midascore.entity.UserRecord;
import com.jpmc.midascore.entity.UserRole;
import com.jpmc.midascore.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.Instant;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RoleAuthorizationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private DatabaseConduit databaseConduit;

    @Autowired
    private AppUserRepository appUserRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TransactionRepository transactionRepository;

    @Autowired
    private FraudPredictionRepository fraudPredictionRepository;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private UserRecord acc1;
    private UserRecord acc2;
    private String cust1Bearer;
    private String cust2Bearer;
    private String analystBearer;
    private String adminBearer;

    @BeforeEach
    void setUp() {
        fraudPredictionRepository.deleteAll();
        transactionRepository.deleteAll();
        appUserRepository.deleteAll();
        userRepository.deleteAll();

        acc1 = databaseConduit.save(new UserRecord("cust1_acct", new BigDecimal("1000.00")));
        acc2 = databaseConduit.save(new UserRecord("cust2_acct", new BigDecimal("500.00")));

        String hash = passwordEncoder.encode("Pass12345!");
        Instant now = Instant.now();

        AppUser cust1 = appUserRepository.save(new AppUser("cust1", "c1@example.com", hash, UserRole.CUSTOMER, true, acc1.getId(), now));
        AppUser cust2 = appUserRepository.save(new AppUser("cust2", "c2@example.com", hash, UserRole.CUSTOMER, true, acc2.getId(), now));
        AppUser analyst = appUserRepository.save(new AppUser("analyst1", "an@example.com", hash, UserRole.ANALYST, true, null, now));
        AppUser admin = appUserRepository.save(new AppUser("admin1", "ad@example.com", hash, UserRole.ADMIN, true, null, now));

        cust1Bearer = "Bearer " + jwtService.generateToken(cust1);
        cust2Bearer = "Bearer " + jwtService.generateToken(cust2);
        analystBearer = "Bearer " + jwtService.generateToken(analyst);
        adminBearer = "Bearer " + jwtService.generateToken(admin);
    }

    @Test
    void unauthenticatedRequestsReturn401() throws Exception {
        mockMvc.perform(get("/api/accounts/me/balance")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/analytics/overview")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/users")).andExpect(status().isUnauthorized());
    }

    @Test
    void customerOwnershipAndIsolationEnforced() throws Exception {
        // Customer 1 accesses own balance & own profile
        mockMvc.perform(get("/api/accounts/me/balance").header("Authorization", cust1Bearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amount").value(1000.0));

        mockMvc.perform(get("/api/analytics/customers/" + acc1.getId() + "/profile").header("Authorization", cust1Bearer))
                .andExpect(status().isOk());

        // Customer 1 CANNOT access Customer 2's balance or profile -> 403
        mockMvc.perform(get("/balance").param("userId", acc2.getId().toString()).header("Authorization", cust1Bearer))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/analytics/customers/" + acc2.getId() + "/profile").header("Authorization", cust1Bearer))
                .andExpect(status().isForbidden());

        // Customer 1 transfers from own account via /api/transactions/transfer
        mockMvc.perform(post("/api/transactions/transfer")
                        .header("Authorization", cust1Bearer)
                        .header("Idempotency-Key", "shared-idem")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"recipientId\":" + acc2.getId() + ",\"amount\":100.00}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.senderNewBalance").value(900.00));

        // Customer 2 using the same Idempotency-Key executes their own transfer (not Customer 1's replay!)
        mockMvc.perform(post("/api/transactions/transfer")
                        .header("Authorization", cust2Bearer)
                        .header("Idempotency-Key", "shared-idem")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"recipientId\":" + acc1.getId() + ",\"amount\":50.00}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.senderNewBalance").value(550.00));

        // Customer 1 CANNOT initiate transfer from Customer 2's account via legacy /api/transactions -> 403
        mockMvc.perform(post("/api/transactions")
                        .header("Authorization", cust1Bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"senderId\":" + acc2.getId() + ",\"recipientId\":" + acc1.getId() + ",\"amount\":10.00}"))
                .andExpect(status().isForbidden());

        // Customer CANNOT access admin or aggregate analytics -> 403
        mockMvc.perform(get("/api/admin/users").header("Authorization", cust1Bearer)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/analytics/overview").header("Authorization", cust1Bearer)).andExpect(status().isForbidden());
    }

    @Test
    void analystPermissionsAndPseudonymizationEnforced() throws Exception {
        mockMvc.perform(get("/api/analytics/overview").header("Authorization", analystBearer))
                .andExpect(status().isOk());

        // Top customers pseudonymized for ANALYST
        mockMvc.perform(get("/api/analytics/customers/top").header("Authorization", analystBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.customers[0].customerName").value("Customer #" + acc1.getId()));

        // ANALYST CANNOT transfer money, view individual customer profile, or access admin endpoints
        mockMvc.perform(post("/api/transactions/transfer")
                        .header("Authorization", analystBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"recipientId\":" + acc2.getId() + ",\"amount\":10.00}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/analytics/customers/" + acc1.getId() + "/profile").header("Authorization", analystBearer))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/users").header("Authorization", analystBearer))
                .andExpect(status().isForbidden());

        // ADMIN succeeds on admin endpoints
        mockMvc.perform(get("/api/admin/users").header("Authorization", adminBearer))
                .andExpect(status().isOk());
    }
}
