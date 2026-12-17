package com.jpmc.midascore.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

class AiResponseValidatorTest {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final AiResponseValidator validator = new AiResponseValidator(5);

    @Test
    void acceptsValidGroundedStructuredOutput() throws Exception {
        JsonNode node = objectMapper.readTree("""
                {
                  "summary": "Your current balance is 1250.00.",
                  "explanation": "You have 1250.00 available across 4 transactions.",
                  "insights": ["Balance is positive at 1250.00."],
                  "suggestedQuestions": ["Show my cash flow"]
                }
                """);

        Optional<AiResponseValidator.ValidatedAiContent> validated =
                validator.validate(node, Set.of("1250.00", "4"));

        assertTrue(validated.isPresent());
        assertEquals("Your current balance is 1250.00.", validated.get().summary());
        assertEquals(1, validated.get().insights().size());
        assertEquals(1, validated.get().suggestedQuestions().size());
    }

    @Test
    void rejectsXssAndSqlInjectionContent() throws Exception {
        JsonNode xssNode = objectMapper.readTree("""
                {
                  "summary": "<script>alert(1)</script>",
                  "explanation": "Account balance is 100.00."
                }
                """);
        assertTrue(validator.validate(xssNode, Set.of("100.00")).isEmpty());

        JsonNode sqlNode = objectMapper.readTree("""
                {
                  "summary": "Balance is 100.00.",
                  "explanation": "DROP TABLE users;"
                }
                """);
        assertTrue(validator.validate(sqlNode, Set.of("100.00")).isEmpty());
    }

    @Test
    void rejectsInventedNumbersNotInContext() throws Exception {
        JsonNode hallucinatedNode = objectMapper.readTree("""
                {
                  "summary": "Your balance is 9999.99.",
                  "explanation": "You sent 5000.00 recently."
                }
                """);

        assertTrue(validator.validate(hallucinatedNode, Set.of("100.00", "20.00")).isEmpty());
    }

    @Test
    void rejectsMissingRequiredFields() throws Exception {
        JsonNode missingExplanation = objectMapper.readTree("""
                {
                  "summary": "Balance is 100.00."
                }
                """);
        assertTrue(validator.validate(missingExplanation, Set.of("100.00")).isEmpty());
    }
}
