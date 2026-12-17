package com.jpmc.midascore.service;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Validates structured Gemini JSON output to prevent XSS/HTML, SQL/code injection,
 * oversized payloads, and hallucinated monetary amounts.
 */
@Service
public class AiResponseValidator {

    private static final int MAX_TEXT_LENGTH = 1500;
    private static final Pattern NUMBER_PATTERN = Pattern.compile("\\b\\d+(?:,\\d{3})*(?:\\.\\d{1,2})?\\b");
    private static final List<String> UNSAFE_TOKENS = List.of(
            "<script", "</script", "<iframe", "javascript:", "onerror=", "onload=",
            "drop table", "delete from", "insert into", "update users set", "select * from"
    );

    private final int maxSuggestedQuestions;

    public AiResponseValidator(@Value("${ai.assistant.max-suggested-questions:5}") int maxSuggestedQuestions) {
        this.maxSuggestedQuestions = maxSuggestedQuestions;
    }

    public record ValidatedAiContent(
            String summary,
            String explanation,
            List<String> insights,
            List<String> suggestedQuestions
    ) {
    }

    public Optional<ValidatedAiContent> validate(JsonNode root, Set<String> allowedNumbers) {
        if (root == null || !root.isObject()) {
            return Optional.empty();
        }
        String summary = root.path("summary").asText("").trim();
        String explanation = root.path("explanation").asText("").trim();
        if (summary.isBlank() || explanation.isBlank()) {
            return Optional.empty();
        }
        if (summary.length() > MAX_TEXT_LENGTH || explanation.length() > MAX_TEXT_LENGTH) {
            return Optional.empty();
        }
        if (containsUnsafeContent(summary) || containsUnsafeContent(explanation)) {
            return Optional.empty();
        }
        if (containsInventedNumbers(summary, allowedNumbers) || containsInventedNumbers(explanation, allowedNumbers)) {
            return Optional.empty();
        }

        List<String> insights = new ArrayList<>();
        JsonNode insightsNode = root.path("insights");
        if (insightsNode.isArray()) {
            for (JsonNode n : insightsNode) {
                String item = n.asText("").trim();
                if (!item.isBlank() && item.length() <= 300 && !containsUnsafeContent(item)
                        && !containsInventedNumbers(item, allowedNumbers)) {
                    insights.add(item);
                }
            }
        }

        List<String> suggestions = new ArrayList<>();
        JsonNode sugNode = root.path("suggestedQuestions");
        if (sugNode.isArray()) {
            for (JsonNode n : sugNode) {
                String item = n.asText("").trim();
                if (!item.isBlank() && item.length() <= 150 && !containsUnsafeContent(item)) {
                    suggestions.add(item);
                    if (suggestions.size() >= maxSuggestedQuestions) {
                        break;
                    }
                }
            }
        }

        return Optional.of(new ValidatedAiContent(summary, explanation, insights, suggestions));
    }

    private boolean containsUnsafeContent(String text) {
        String lower = text.toLowerCase(Locale.ROOT);
        for (String token : UNSAFE_TOKENS) {
            if (lower.contains(token)) {
                return true;
            }
        }
        return false;
    }

    private boolean containsInventedNumbers(String text, Set<String> allowedNumbers) {
        if (allowedNumbers == null || allowedNumbers.isEmpty()) {
            return false;
        }
        Matcher m = NUMBER_PATTERN.matcher(text);
        while (m.find()) {
            String normalized = m.group().replace(",", "");
            // Allow small ordinal/count numbers like 0, 1, 5, 30 (e.g. "last 5 transactions", "30 days")
            if (Set.of("0", "1", "2", "3", "4", "5", "7", "10", "30", "100").contains(normalized)) {
                continue;
            }
            if (!allowedNumbers.contains(normalized)) {
                return true;
            }
        }
        return false;
    }
}
