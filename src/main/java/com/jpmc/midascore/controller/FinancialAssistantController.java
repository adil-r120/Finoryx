package com.jpmc.midascore.controller;

import com.jpmc.midascore.dto.assistant.ChatRequest;
import com.jpmc.midascore.dto.assistant.ChatResponse;
import com.jpmc.midascore.dto.assistant.ConversationResponse;
import com.jpmc.midascore.dto.assistant.SuggestedQuestionResponse;
import com.jpmc.midascore.security.AccountAccessService;
import com.jpmc.midascore.security.AuthenticatedUser;
import com.jpmc.midascore.service.ConversationService;
import com.jpmc.midascore.service.FinancialAssistantService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/assistant")
@CrossOrigin(origins = {"http://localhost:33400", "http://127.0.0.1:33400"})
public class FinancialAssistantController {

    private final FinancialAssistantService financialAssistantService;
    private final ConversationService conversationService;
    private final AccountAccessService accountAccessService;

    public FinancialAssistantController(
            FinancialAssistantService financialAssistantService,
            ConversationService conversationService,
            AccountAccessService accountAccessService) {
        this.financialAssistantService = financialAssistantService;
        this.conversationService = conversationService;
        this.accountAccessService = accountAccessService;
    }

    @PostMapping("/chat")
    public ResponseEntity<ChatResponse> chat(@Valid @RequestBody ChatRequest request) {
        AuthenticatedUser user = accountAccessService.requireAuthenticatedUser();
        return ResponseEntity.ok(financialAssistantService.processQuestion(user, request));
    }

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> getStatus() {
        accountAccessService.requireAuthenticatedUser();
        return ResponseEntity.ok(financialAssistantService.getStatus());
    }

    @GetMapping("/suggestions")
    public ResponseEntity<SuggestedQuestionResponse> getSuggestions() {
        AuthenticatedUser user = accountAccessService.requireAuthenticatedUser();
        return ResponseEntity.ok(financialAssistantService.getSuggestedQuestions(user.role()));
    }

    @GetMapping("/conversations")
    public ResponseEntity<Page<ConversationResponse>> listConversations(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        AuthenticatedUser user = accountAccessService.requireAuthenticatedUser();
        return ResponseEntity.ok(conversationService.listConversations(user.userId(), page, size));
    }

    @GetMapping("/conversations/{conversationId}")
    public ResponseEntity<ConversationResponse> getConversation(@PathVariable String conversationId) {
        AuthenticatedUser user = accountAccessService.requireAuthenticatedUser();
        return ResponseEntity.ok(conversationService.getConversation(user.userId(), conversationId));
    }

    @DeleteMapping("/conversations/{conversationId}")
    public ResponseEntity<Map<String, String>> deleteConversation(@PathVariable String conversationId) {
        AuthenticatedUser user = accountAccessService.requireAuthenticatedUser();
        conversationService.deleteConversation(user.userId(), conversationId);
        return ResponseEntity.ok(Map.of(
                "status", "DELETED",
                "conversationId", conversationId
        ));
    }
}
