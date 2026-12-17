package com.jpmc.midascore.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jpmc.midascore.dto.auth.ChangePasswordRequest;
import com.jpmc.midascore.dto.auth.LoginRequest;
import com.jpmc.midascore.dto.auth.RegisterRequest;
import com.jpmc.midascore.entity.AppUser;
import com.jpmc.midascore.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private AppUserRepository appUserRepository;

    @Autowired
    private RevokedTokenRepository revokedTokenRepository;

    @Autowired
    private SecurityAuditRepository securityAuditRepository;

    @Autowired
    private TransactionRepository transactionRepository;

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void setUp() {
        revokedTokenRepository.deleteAll();
        securityAuditRepository.deleteAll();
        appUserRepository.deleteAll();
        transactionRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void registrationValidationAndBcryptAndRoleProtection() throws Exception {
        // Valid registration creates CUSTOMER with 0.00 financial account
        RegisterRequest req = new RegisterRequest("cust_one", "CUST_One@Example.com", "StrongPass123!", "StrongPass123!");
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.username").value("cust_one"))
                .andExpect(jsonPath("$.email").value("cust_one@example.com"))
                .andExpect(jsonPath("$.role").value("CUSTOMER"))
                .andExpect(jsonPath("$.financialAccountId").isNumber())
                .andExpect(jsonPath("$.passwordHash").doesNotExist());

        AppUser saved = appUserRepository.findByUsernameIgnoreCase("cust_one").orElseThrow();
        assertTrue(saved.getPasswordHash().startsWith("$2"));
        assertNotEquals("StrongPass123!", saved.getPasswordHash());

        // Duplicate username -> 409
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new RegisterRequest("cust_one", "other@example.com", "StrongPass123!", "StrongPass123!"))))
                .andExpect(status().isConflict());

        // Duplicate email -> 409
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new RegisterRequest("cust_two", "cust_one@example.com", "StrongPass123!", "StrongPass123!"))))
                .andExpect(status().isConflict());

        // Mismatched confirmPassword -> 400
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new RegisterRequest("cust_three", "c3@example.com", "StrongPass123!", "Different123!"))))
                .andExpect(status().isBadRequest());

        // Public registration rejecting unknown fields like role=ADMIN or financialAccountId
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"attacker\",\"email\":\"att@example.com\",\"password\":\"StrongPass123!\",\"confirmPassword\":\"StrongPass123!\",\"role\":\"ADMIN\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void loginThrottlingLogoutAndPasswordChangeInvalidateTokens() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new RegisterRequest("login_user", "login@example.com", "InitialPass123!", "InitialPass123!"))))
                .andExpect(status().isCreated());

        // 5 failed attempts trigger 429 cooldown
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/api/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new LoginRequest("login_user", "WrongPass!"))))
                    .andExpect(status().isUnauthorized());
        }
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("login_user", "InitialPass123!"))))
                .andExpect(status().isTooManyRequests());

        // Re-login from a distinct client source IP for logout + password change verification
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new RegisterRequest("active_user", "active@example.com", "InitialPass123!", "InitialPass123!"))))
                .andExpect(status().isCreated());

        MvcResult loginRes = mockMvc.perform(post("/api/auth/login")
                        .with(r -> { r.setRemoteAddr("10.0.0.2"); return r; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("active@example.com", "InitialPass123!"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andReturn();

        JsonNode json = objectMapper.readTree(loginRes.getResponse().getContentAsString());
        String token = json.get("accessToken").asText();

        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("active_user"))
                .andExpect(jsonPath("$.privileges").isArray())
                .andExpect(jsonPath("$.privileges[0]").value("OWN_ACCOUNT_VIEW"));

        // Change password invalidates existing token
        mockMvc.perform(put("/api/profile/password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new ChangePasswordRequest("InitialPass123!", "UpdatedPass123!", "UpdatedPass123!"))))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());

        // Re-login with new password and logout revokes token
        MvcResult login2 = mockMvc.perform(post("/api/auth/login")
                        .with(r -> { r.setRemoteAddr("10.0.0.2"); return r; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("active_user", "UpdatedPass123!"))))
                .andExpect(status().isOk())
                .andReturn();
        String token2 = objectMapper.readTree(login2.getResponse().getContentAsString()).get("accessToken").asText();

        mockMvc.perform(post("/api/auth/logout").header("Authorization", "Bearer " + token2))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/profile").header("Authorization", "Bearer " + token2))
                .andExpect(status().isUnauthorized());

        assertTrue(securityAuditRepository.count() >= 5);
    }

    @Test
    void refreshCookie_restoresSessionAndLogoutClearsCookie() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new RegisterRequest("refresh_user", "refresh_user@example.com", "RefreshPass123!", "RefreshPass123!"))))
                .andExpect(status().isCreated());

        MvcResult loginRes = mockMvc.perform(post("/api/auth/login")
                        .with(r -> { r.setRemoteAddr("10.0.0.3"); return r; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("refresh_user", "RefreshPass123!"))))
                .andExpect(status().isOk())
                .andExpect(cookie().exists("midascore_session"))
                .andExpect(cookie().httpOnly("midascore_session", true))
                .andReturn();

        var sessionCookie = loginRes.getResponse().getCookie("midascore_session");

        mockMvc.perform(post("/api/auth/refresh"))
                .andExpect(status().isUnauthorized());

        MvcResult refreshRes = mockMvc.perform(post("/api/auth/refresh").cookie(sessionCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(cookie().exists("midascore_session"))
                .andReturn();

        String refreshedToken = objectMapper.readTree(refreshRes.getResponse().getContentAsString()).get("accessToken").asText();

        mockMvc.perform(post("/api/auth/logout").header("Authorization", "Bearer " + refreshedToken))
                .andExpect(status().isOk())
                .andExpect(cookie().maxAge("midascore_session", 0));
    }
}
