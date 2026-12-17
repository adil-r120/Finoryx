package com.jpmc.midascore.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jpmc.midascore.entity.AppUser;
import com.jpmc.midascore.entity.UserRole;
import com.jpmc.midascore.repository.AppUserRepository;
import com.jpmc.midascore.repository.ChatConversationRepository;
import com.jpmc.midascore.repository.ChatMessageRepository;
import com.jpmc.midascore.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Instant;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class FinancialAssistantControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private AppUserRepository appUserRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private ChatConversationRepository conversationRepository;

    @Autowired
    private ChatMessageRepository messageRepository;

    private String customerToken;
    private String otherCustomerToken;
    private String analystToken;
    private String adminToken;

    @BeforeEach
    void setUp() throws Exception {
        messageRepository.deleteAll();
        conversationRepository.deleteAll();

        customerToken = registerAndLogin("asst_cust1", "asst_cust1@example.com", "StrongPass!123");
        otherCustomerToken = registerAndLogin("asst_cust2", "asst_cust2@example.com", "StrongPass!123");

        AppUser analyst = appUserRepository.save(new AppUser(
                "asst_analyst", "asst_analyst@example.com",
                passwordEncoder.encode("StrongPass!123"), UserRole.ANALYST, true, null, Instant.now()));
        analystToken = jwtService.generateToken(analyst);

        AppUser admin = appUserRepository.save(new AppUser(
                "asst_admin", "asst_admin@example.com",
                passwordEncoder.encode("StrongPass!123"), UserRole.ADMIN, true, null, Instant.now()));
        adminToken = jwtService.generateToken(admin);
    }

    private String registerAndLogin(String username, String email, String password) throws Exception {
        String registerBody = String.format("""
                {"username":"%s","email":"%s","password":"%s","confirmPassword":"%s"}
                """, username, email, password, password);
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody))
                .andExpect(status().isCreated());

        String loginBody = String.format("""
                {"identifier":"%s","password":"%s"}
                """, username, password);
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).path("accessToken").asText();
    }

    @Test
    void rejectsUnauthenticatedRequests() throws Exception {
        mockMvc.perform(get("/api/assistant/status"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/assistant/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"What is my balance?\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void customerCanChatAndManageOwnConversationsOnly() throws Exception {
        MvcResult chatResult = mockMvc.perform(post("/api/assistant/chat")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"What is my balance?\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.intent").value("BALANCE_INQUIRY"))
                .andExpect(jsonPath("$.responseMode").value("LOCAL_DATA"))
                .andReturn();

        JsonNode chatJson = objectMapper.readTree(chatResult.getResponse().getContentAsString());
        String conversationId = chatJson.path("conversationId").asText();

        mockMvc.perform(get("/api/assistant/conversations/" + conversationId)
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.conversationId").value(conversationId));

        mockMvc.perform(get("/api/assistant/conversations/" + conversationId)
                        .header("Authorization", "Bearer " + otherCustomerToken))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/assistant/conversations/" + conversationId)
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DELETED"));
    }

    @Test
    void enforcesRoleScopesAndValidation() throws Exception {
        mockMvc.perform(post("/api/assistant/chat")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"Show platform overview\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/assistant/chat")
                        .header("Authorization", "Bearer " + analystToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"Show fraud monitoring statistics\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.intent").value("FRAUD_SUMMARY"));

        mockMvc.perform(post("/api/assistant/chat")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"Show platform overview\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.intent").value("PLATFORM_OVERVIEW"));

        String oversized = "a".repeat(1001);
        mockMvc.perform(post("/api/assistant/chat")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"" + oversized + "\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void returnsStatusAndSuggestionsForAuthenticatedUser() throws Exception {
        mockMvc.perform(get("/api/assistant/status")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.geminiEnabled").value(false))
                .andExpect(jsonPath("$.mode").value("LOCAL_FALLBACK"));

        mockMvc.perform(get("/api/assistant/suggestions")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("CUSTOMER"))
                .andExpect(jsonPath("$.suggestions").isArray());
    }

    @Test
    void customerCanAccessOwnComparisonOverviewAndTrendsButNotPlatformWide() throws Exception {
        mockMvc.perform(post("/api/assistant/chat")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"Compare my financial activity with last month.\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.intent").value("FINANCIAL_COMPARISON"))
                .andExpect(jsonPath("$.answer").value(org.hamcrest.Matchers.containsString("Personal comparison")));

        mockMvc.perform(post("/api/assistant/chat")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"Give me a financial overview.\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.intent").value("MONTHLY_SUMMARY"));

        mockMvc.perform(post("/api/assistant/chat")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"Show my transaction trends\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.intent").value("TRANSACTION_TRENDS"));

        mockMvc.perform(post("/api/assistant/chat")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"Compare platform-wide financial activity\"}"))
                .andExpect(status().isForbidden());
    }
}
