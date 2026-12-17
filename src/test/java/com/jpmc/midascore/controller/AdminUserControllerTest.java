package com.jpmc.midascore.controller;

import com.jpmc.midascore.entity.AppUser;
import com.jpmc.midascore.entity.UserRole;
import com.jpmc.midascore.repository.AppUserRepository;
import com.jpmc.midascore.repository.SecurityAuditRepository;
import com.jpmc.midascore.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AdminUserControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AppUserRepository appUserRepository;

    @Autowired
    private SecurityAuditRepository securityAuditRepository;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private AppUser admin;
    private AppUser customer;
    private String adminBearer;
    private String customerBearer;

    @BeforeEach
    void setUp() {
        securityAuditRepository.deleteAll();
        appUserRepository.deleteAll();
        String hash = passwordEncoder.encode("Pass12345!");
        Instant now = Instant.now();
        admin = appUserRepository.save(new AppUser("sys_admin", "sys_admin@example.com", hash, UserRole.ADMIN, true, null, now));
        customer = appUserRepository.save(new AppUser("sys_cust", "sys_cust@example.com", hash, UserRole.CUSTOMER, true, 1L, now));
        adminBearer = "Bearer " + jwtService.generateToken(admin);
        customerBearer = "Bearer " + jwtService.generateToken(customer);
    }

    @Test
    void adminDeactivationInvalidatesExistingTokensAndProtectsLastAdmin() throws Exception {
        // Deactivating self is rejected
        mockMvc.perform(patch("/api/admin/users/" + admin.getId() + "/status")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"enabled\":false}"))
                .andExpect(status().isBadRequest());

        // Deactivating customer succeeds and immediately invalidates customer's existing token
        mockMvc.perform(patch("/api/admin/users/" + customer.getId() + "/status")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"enabled\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(false));

        mockMvc.perform(get("/api/auth/me").header("Authorization", customerBearer))
                .andExpect(status().isUnauthorized());

        // Reactivating customer does NOT make the old token valid again (tokenVersion incremented)
        mockMvc.perform(patch("/api/admin/users/" + customer.getId() + "/status")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"enabled\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(true));

        mockMvc.perform(get("/api/auth/me").header("Authorization", customerBearer))
                .andExpect(status().isUnauthorized());

        // Security audit records exist and passwordHash is never exposed
        mockMvc.perform(get("/api/admin/users").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].passwordHash").doesNotExist());

        mockMvc.perform(get("/api/admin/security-audits").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(org.hamcrest.Matchers.greaterThanOrEqualTo(2)));
    }
}
