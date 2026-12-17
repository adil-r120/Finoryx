package com.jpmc.midascore.client;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.*;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Component
public class GeminiClient {
    private static final Logger logger = LoggerFactory.getLogger(GeminiClient.class);

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;
    private final boolean enabled;
    private final String apiKey;
    private final String model;
    private final String baseUrl;
    private final int maxOutputTokens;
    private final double temperature;
    private final String systemPrompt;

    public GeminiClient(
            @Qualifier("geminiRestTemplate") RestTemplate restTemplate,
            ObjectMapper objectMapper,
            @Value("${ai.gemini.enabled:false}") boolean enabled,
            @Value("${ai.gemini.api-key:}") String apiKey,
            @Value("${ai.gemini.model:gemini-3.8-flash}") String model,
            @Value("${ai.gemini.base-url:https://generativelanguage.googleapis.com/v1beta/models}") String baseUrl,
            @Value("${ai.gemini.max-output-tokens:500}") int maxOutputTokens,
            @Value("${ai.gemini.temperature:0.2}") double temperature) {
        this.restTemplate = restTemplate;
        this.objectMapper = objectMapper;
        this.enabled = enabled;
        this.apiKey = apiKey;
        this.model = model;
        this.baseUrl = baseUrl;
        this.maxOutputTokens = maxOutputTokens;
        this.temperature = temperature;
        this.systemPrompt = loadSystemPrompt();
    }

    public boolean isAvailable() {
        return enabled && apiKey != null && !apiKey.isBlank() && model != null && !model.isBlank();
    }

    public String getConfiguredModel() {
        return model;
    }

    public Optional<JsonNode> generateStructuredSummary(String sanitizedPrompt) {
        if (!isAvailable()) {
            return Optional.empty();
        }

        String endpoint = String.format("%s/%s:generateContent", baseUrl, model.trim());
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("x-goog-api-key", apiKey.trim());

        Map<String, Object> body = buildRequestBody(sanitizedPrompt);
        try {
            ResponseEntity<String> response = restTemplate.exchange(
                    endpoint,
                    HttpMethod.POST,
                    new HttpEntity<>(body, headers),
                    String.class
            );
            if (!response.getStatusCode().is2xxSuccessful() || response.getBody() == null) {
                logger.warn("Gemini API returned empty/non-2xx status: {}", response.getStatusCode());
                return Optional.empty();
            }

            JsonNode root = objectMapper.readTree(response.getBody());
            JsonNode candidates = root.path("candidates");
            if (!candidates.isArray() || candidates.isEmpty()) {
                logger.warn("Gemini API returned no candidates (possibly blocked).");
                return Optional.empty();
            }

            JsonNode first = candidates.get(0);
            String finishReason = first.path("finishReason").asText("");
            if ("SAFETY".equalsIgnoreCase(finishReason)
                    || "RECITATION".equalsIgnoreCase(finishReason)
                    || "MAX_TOKENS".equalsIgnoreCase(finishReason)) {
                logger.warn("Gemini API blocked or incomplete output with finishReason={}", finishReason);
                return Optional.empty();
            }

            JsonNode parts = first.path("content").path("parts");
            if (!parts.isArray() || parts.isEmpty()) {
                return Optional.empty();
            }
            String text = parts.get(0).path("text").asText("");
            if (text.isBlank()) {
                return Optional.empty();
            }
            return Optional.of(objectMapper.readTree(text));
        } catch (HttpStatusCodeException e) {
            logger.warn("Gemini API HTTP error status={}", e.getStatusCode().value());
        } catch (RestClientException e) {
            logger.warn("Gemini API network/timeout error: {}", e.getMessage());
        } catch (Exception e) {
            logger.warn("Failed to parse Gemini API response: {}", e.getMessage());
        }
        return Optional.empty();
    }

    private Map<String, Object> buildRequestBody(String sanitizedPrompt) {
        Map<String, Object> schema = Map.of(
                "type", "OBJECT",
                "properties", Map.of(
                        "summary", Map.of("type", "STRING"),
                        "explanation", Map.of("type", "STRING"),
                        "insights", Map.of("type", "ARRAY", "items", Map.of("type", "STRING")),
                        "suggestedQuestions", Map.of("type", "ARRAY", "items", Map.of("type", "STRING"))
                ),
                "required", List.of("summary", "explanation", "insights", "suggestedQuestions")
        );

        Map<String, Object> generationConfig = new LinkedHashMap<>();
        generationConfig.put("temperature", temperature);
        generationConfig.put("maxOutputTokens", maxOutputTokens);
        generationConfig.put("responseMimeType", "application/json");
        generationConfig.put("responseSchema", schema);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("systemInstruction", Map.of("parts", List.of(Map.of("text", systemPrompt))));
        body.put("contents", List.of(Map.of("role", "user", "parts", List.of(Map.of("text", sanitizedPrompt)))));
        body.put("generationConfig", generationConfig);
        return body;
    }

    private String loadSystemPrompt() {
        try {
            ClassPathResource resource = new ClassPathResource("prompts/financial-assistant.txt");
            return new String(resource.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            return "You are the MidasCore Read-Only Financial Assistant. Use only backend-provided context.";
        }
    }
}
