package com.jpmc.midascore.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jpmc.midascore.client.GeminiClient;
import com.jpmc.midascore.dto.assistant.ChatRequest;
import com.jpmc.midascore.dto.assistant.ChatResponse;
import com.jpmc.midascore.entity.UserRecord;
import com.jpmc.midascore.entity.UserRole;
import com.jpmc.midascore.exception.TooManyRequestsException;
import com.jpmc.midascore.repository.ChatConversationRepository;
import com.jpmc.midascore.repository.ChatMessageRepository;
import com.jpmc.midascore.repository.UserRepository;
import com.jpmc.midascore.security.AuthenticatedUser;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.time.Clock;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class FinancialAssistantServiceTest {

    @Autowired
    private FinancialIntentService intentService;

    @Autowired
    private FinancialContextService contextService;

    @Autowired
    private ConversationService conversationService;

    @Autowired
    private AiResponseValidator responseValidator;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private Clock clock;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ChatConversationRepository conversationRepository;

    @Autowired
    private ChatMessageRepository messageRepository;

    private UserRecord customerAccount;

    @BeforeEach
    void setUp() {
        messageRepository.deleteAll();
        conversationRepository.deleteAll();
        customerAccount = userRepository.save(new UserRecord("assistant_cust", new BigDecimal("1500.00")));
    }

    @Test
    void returnsLocalDataWhenGeminiIsDisabled() {
        GeminiClient disabledClient = new GeminiClient(
                new RestTemplate(), objectMapper, false, "", "gemini-3.8-flash",
                "https://generativelanguage.googleapis.com/v1beta/models", 500, 0.2);

        FinancialAssistantService service = new FinancialAssistantService(
                intentService, contextService, conversationService, disabledClient,
                responseValidator, objectMapper, clock, 10);

        AuthenticatedUser customer = new AuthenticatedUser(
                101L, "assistant_cust", UserRole.CUSTOMER, customerAccount.getId(), 1L, "jti-1");

        ChatResponse response = service.processQuestion(customer, new ChatRequest("What is my balance?", null));
        assertEquals("LOCAL_DATA", response.responseMode());
        assertEquals("BALANCE_INQUIRY", response.intent());
        assertTrue(response.answer().contains("1500.00"));
        assertNotNull(response.conversationId());
    }

    @Test
    void returnsAiAssistedWhenGeminiProvidesValidGroundedJson() {
        GeminiClient stubClient = new GeminiClient(
                new RestTemplate(), objectMapper, true, "dummy-key", "gemini-3.8-flash",
                "https://generativelanguage.googleapis.com/v1beta/models", 500, 0.2) {
            @Override
            public boolean isAvailable() {
                return true;
            }

            @Override
            public Optional<JsonNode> generateStructuredSummary(String sanitizedPrompt) {
                try {
                    return Optional.of(objectMapper.readTree("""
                            {
                              "summary": "You transferred 0.00 across 0 outgoing transactions.",
                              "explanation": "No outgoing transfers were recorded.",
                              "insights": ["Outgoing total is 0.00."],
                              "suggestedQuestions": ["What is my balance?"]
                            }
                            """));
                } catch (Exception e) {
                    return Optional.empty();
                }
            }
        };

        FinancialAssistantService service = new FinancialAssistantService(
                intentService, contextService, conversationService, stubClient,
                responseValidator, objectMapper, clock, 10);

        AuthenticatedUser customer = new AuthenticatedUser(
                102L, "assistant_cust", UserRole.CUSTOMER, customerAccount.getId(), 1L, "jti-2");

        ChatResponse response = service.processQuestion(customer, new ChatRequest("How much did I send?", null));
        assertEquals("AI_ASSISTED", response.responseMode());
        assertTrue(response.answer().contains("0.00"));
    }

    @Test
    void fallsBackToDeterministicAnswerWhenGeminiReturnsInventedNumbers() {
        GeminiClient hallucinatingClient = new GeminiClient(
                new RestTemplate(), objectMapper, true, "dummy-key", "gemini-3.8-flash",
                "https://generativelanguage.googleapis.com/v1beta/models", 500, 0.2) {
            @Override
            public boolean isAvailable() {
                return true;
            }

            @Override
            public Optional<JsonNode> generateStructuredSummary(String sanitizedPrompt) {
                try {
                    return Optional.of(objectMapper.readTree("""
                            {
                              "summary": "Your balance is 999999.00.",
                              "explanation": "Hallucinated balance 999999.00."
                            }
                            """));
                } catch (Exception e) {
                    return Optional.empty();
                }
            }
        };

        FinancialAssistantService service = new FinancialAssistantService(
                intentService, contextService, conversationService, hallucinatingClient,
                responseValidator, objectMapper, clock, 10);

        AuthenticatedUser customer = new AuthenticatedUser(
                103L, "assistant_cust", UserRole.CUSTOMER, customerAccount.getId(), 1L, "jti-3");

        ChatResponse response = service.processQuestion(customer, new ChatRequest("How much did I send?", null));
        assertEquals("FALLBACK", response.responseMode());
        assertTrue(response.answer().contains("0.00"));
        assertFalse(response.answer().contains("999999.00"));
    }

    @Test
    void enforcesPerUserRateLimitAndRoleAuthorization() {
        GeminiClient disabledClient = new GeminiClient(
                new RestTemplate(), objectMapper, false, "", "gemini-3.8-flash",
                "https://generativelanguage.googleapis.com/v1beta/models", 500, 0.2);

        FinancialAssistantService service = new FinancialAssistantService(
                intentService, contextService, conversationService, disabledClient,
                responseValidator, objectMapper, clock, 2);

        AuthenticatedUser customer = new AuthenticatedUser(
                104L, "assistant_cust", UserRole.CUSTOMER, customerAccount.getId(), 1L, "jti-4");

        assertThrows(AccessDeniedException.class, () ->
                service.processQuestion(customer, new ChatRequest("Show platform overview", null)));

        service.processQuestion(customer, new ChatRequest("What is my balance?", null));
        assertThrows(TooManyRequestsException.class, () ->
                service.processQuestion(customer, new ChatRequest("What is my balance?", null)));
    }
}
