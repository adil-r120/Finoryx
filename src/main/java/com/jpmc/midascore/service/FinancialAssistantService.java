package com.jpmc.midascore.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jpmc.midascore.client.GeminiClient;
import com.jpmc.midascore.dto.assistant.ChatRequest;
import com.jpmc.midascore.dto.assistant.ChatResponse;
import com.jpmc.midascore.dto.assistant.SuggestedQuestionResponse;
import com.jpmc.midascore.entity.ChatConversation;
import com.jpmc.midascore.entity.FinancialIntent;
import com.jpmc.midascore.entity.UserRole;
import com.jpmc.midascore.exception.TooManyRequestsException;
import com.jpmc.midascore.security.AuthenticatedUser;
import com.jpmc.midascore.service.AnalyticsDateService.DateRange;
import com.jpmc.midascore.service.FinancialContextService.FinancialContextResult;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class FinancialAssistantService {

    private static final int MAX_TRACKED_USERS = 10_000;

    private final FinancialIntentService intentService;
    private final FinancialContextService contextService;
    private final ConversationService conversationService;
    private final GeminiClient geminiClient;
    private final AiResponseValidator responseValidator;
    private final ObjectMapper objectMapper;
    private final Clock clock;
    private final int rateLimitPerMinute;
    private final ConcurrentHashMap<Long, Deque<Instant>> rateWindow = new ConcurrentHashMap<>();

    public FinancialAssistantService(
            FinancialIntentService intentService,
            FinancialContextService contextService,
            ConversationService conversationService,
            GeminiClient geminiClient,
            AiResponseValidator responseValidator,
            ObjectMapper objectMapper,
            Clock clock,
            @Value("${ai.assistant.rate-limit-per-minute:10}") int rateLimitPerMinute) {
        this.intentService = intentService;
        this.contextService = contextService;
        this.conversationService = conversationService;
        this.geminiClient = geminiClient;
        this.responseValidator = responseValidator;
        this.objectMapper = objectMapper;
        this.clock = clock;
        this.rateLimitPerMinute = rateLimitPerMinute;
    }

    public ChatResponse processQuestion(AuthenticatedUser user, ChatRequest request) {
        enforceRateLimit(user.userId());

        ChatConversation conversation = conversationService.getOrCreateConversation(
                user.userId(), request.conversationId(), request.message());

        FinancialIntent intent = intentService.identifyIntent(request.message(), conversation.getLastIntent());
        DateRange range = intentService.resolveDateRange(request.message());

        conversationService.appendMessage(conversation, "USER", request.message(), intent, null);

        FinancialContextResult ctx = contextService.buildContext(user, intent, range);
        if (!ctx.authorized()) {
            conversationService.appendMessage(conversation, "ASSISTANT", ctx.deterministicAnswer(), intent, "UNSUPPORTED");
            throw new AccessDeniedException(ctx.deterministicAnswer());
        }

        String finalAnswer = ctx.deterministicAnswer();
        String responseMode;
        List<String> suggestions = getSuggestedQuestions(user.role()).suggestions();

        if (intent == FinancialIntent.UNSUPPORTED) {
            responseMode = "UNSUPPORTED";
        } else if (!ctx.dataAvailable()) {
            responseMode = "NO_DATA";
        } else if (ctx.preferLocalOnly()) {
            responseMode = "LOCAL_DATA";
        } else if (!geminiClient.isAvailable()) {
            responseMode = "FALLBACK";
        } else {
            Optional<AiResponseValidator.ValidatedAiContent> aiOut = tryGenerateWithGemini(ctx);
            if (aiOut.isPresent()) {
                var validated = aiOut.get();
                finalAnswer = validated.summary() + " " + validated.explanation();
                if (!validated.suggestedQuestions().isEmpty()) {
                    suggestions = validated.suggestedQuestions();
                }
                responseMode = "AI_ASSISTED";
            } else {
                responseMode = "FALLBACK";
            }
        }

        conversationService.appendMessage(conversation, "ASSISTANT", finalAnswer, intent, responseMode);
        return new ChatResponse(
                conversation.getId(),
                intent.name(),
                finalAnswer,
                responseMode,
                ctx.dataAvailable(),
                suggestions,
                Instant.now(clock)
        );
    }

    public SuggestedQuestionResponse getSuggestedQuestions(UserRole role) {
        List<String> list = switch (role) {
            case CUSTOMER -> List.of(
                    "What is my current balance?",
                    "Show my last five transactions.",
                    "Summarize this month's activity.",
                    "How much money did I receive?",
                    "Show my suspicious transactions."
            );
            case ADMIN -> List.of(
                    "Show today's financial overview.",
                    "Summarize rejected transactions.",
                    "Show fraud monitoring statistics.",
                    "Compare monthly transaction activity."
            );
            case ANALYST -> List.of(
                    "Show monthly transaction trends.",
                    "Compare customer segments.",
                    "Show prediction coverage.",
                    "Summarize transaction performance."
            );
        };
        return new SuggestedQuestionResponse(role.name(), list);
    }

    public Map<String, Object> getStatus() {
        return Map.of(
                "geminiEnabled", geminiClient.isAvailable(),
                "model", geminiClient.getConfiguredModel(),
                "mode", geminiClient.isAvailable() ? "AI_ASSISTED_WITH_FALLBACK" : "LOCAL_FALLBACK"
        );
    }

    private Optional<AiResponseValidator.ValidatedAiContent> tryGenerateWithGemini(FinancialContextResult ctx) {
        try {
            String contextJson = objectMapper.writeValueAsString(ctx.sanitizedContext());
            String prompt = "Explain the following verified MidasCore financial context concisely in JSON. "
                    + "Use ONLY these numbers and facts: " + contextJson;
            Optional<JsonNode> raw = geminiClient.generateStructuredSummary(prompt);
            return raw.flatMap(node -> responseValidator.validate(node, ctx.allowedNumbers()));
        } catch (Exception e) {
            return Optional.empty();
        }
    }

    private void enforceRateLimit(Long userId) {
        if (rateWindow.size() >= MAX_TRACKED_USERS && !rateWindow.containsKey(userId)) {
            rateWindow.clear();
        }
        Instant now = Instant.now(clock);
        Instant cutoff = now.minusSeconds(60);
        Deque<Instant> timestamps = rateWindow.computeIfAbsent(userId, k -> new ArrayDeque<>());
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && timestamps.peekFirst().isBefore(cutoff)) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= rateLimitPerMinute) {
                throw new TooManyRequestsException("Assistant rate limit exceeded. Please wait before sending more questions.");
            }
            timestamps.addLast(now);
        }
    }
}
