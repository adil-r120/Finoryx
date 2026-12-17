package com.jpmc.midascore.client;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;

import java.net.SocketTimeoutException;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

class GeminiClientTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void returnsEmptyWhenDisabledOrMissingApiKey() {
        RestTemplate restTemplate = new RestTemplate();
        GeminiClient disabledClient = new GeminiClient(
                restTemplate, objectMapper, false, "test-key", "gemini-3.8-flash",
                "https://generativelanguage.googleapis.com/v1beta/models", 500, 0.2);
        assertFalse(disabledClient.isAvailable());
        assertTrue(disabledClient.generateStructuredSummary("prompt").isEmpty());

        GeminiClient missingKeyClient = new GeminiClient(
                restTemplate, objectMapper, true, "", "gemini-3.8-flash",
                "https://generativelanguage.googleapis.com/v1beta/models", 500, 0.2);
        assertFalse(missingKeyClient.isAvailable());
        assertTrue(missingKeyClient.generateStructuredSummary("prompt").isEmpty());
    }

    @Test
    void parsesValidStructuredJsonResponseAndSendsApiKeyHeader() {
        RestTemplate restTemplate = new RestTemplate();
        MockRestServiceServer server = MockRestServiceServer.createServer(restTemplate);

        GeminiClient client = new GeminiClient(
                restTemplate, objectMapper, true, "dummy-test-key", "gemini-3.8-flash",
                "https://generativelanguage.googleapis.com/v1beta/models", 500, 0.2);

        String responseBody = """
                {
                  "candidates": [
                    {
                      "content": {
                        "parts": [
                          {
                            "text": "{\\"summary\\":\\"Balance is 1000.00.\\",\\"explanation\\":\\"Account balance is 1000.00.\\",\\"insights\\":[\\"Balance is positive\\"],\\"suggestedQuestions\\":[\\"Show my transactions\\"]}"
                          }
                        ]
                      }
                    }
                  ]
                }
                """;

        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("x-goog-api-key", "dummy-test-key"))
                .andRespond(withSuccess(responseBody, MediaType.APPLICATION_JSON));

        Optional<JsonNode> result = client.generateStructuredSummary("Sanitized prompt");
        assertTrue(result.isPresent());
        assertEquals("Balance is 1000.00.", result.get().path("summary").asText());
        server.verify();
    }

    @Test
    void handlesHttpErrorsAndTimeoutsGracefully() {
        for (HttpStatus status : new HttpStatus[]{
                HttpStatus.BAD_REQUEST,
                HttpStatus.UNAUTHORIZED,
                HttpStatus.FORBIDDEN,
                HttpStatus.NOT_FOUND,
                HttpStatus.TOO_MANY_REQUESTS,
                HttpStatus.INTERNAL_SERVER_ERROR
        }) {
            RestTemplate restTemplate = new RestTemplate();
            MockRestServiceServer server = MockRestServiceServer.createServer(restTemplate);
            GeminiClient client = new GeminiClient(
                    restTemplate, objectMapper, true, "dummy-test-key", "gemini-3.8-flash",
                    "https://generativelanguage.googleapis.com/v1beta/models", 500, 0.2);

            server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent"))
                    .andRespond(withStatus(status).body("error"));

            assertTrue(client.generateStructuredSummary("prompt").isEmpty(), "Expected empty for status " + status);
            server.verify();
        }

        RestTemplate timeoutTemplate = new RestTemplate();
        MockRestServiceServer timeoutServer = MockRestServiceServer.createServer(timeoutTemplate);
        GeminiClient timeoutClient = new GeminiClient(
                timeoutTemplate, objectMapper, true, "dummy-test-key", "gemini-3.8-flash",
                "https://generativelanguage.googleapis.com/v1beta/models", 500, 0.2);

        timeoutServer.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent"))
                .andRespond(request -> {
                    throw new ResourceAccessException("Read timed out", new SocketTimeoutException("timeout"));
                });

        assertTrue(timeoutClient.generateStructuredSummary("prompt").isEmpty());
        timeoutServer.verify();
    }

    @Test
    void handlesEmptyOrBlockedCandidates() {
        RestTemplate restTemplate = new RestTemplate();
        MockRestServiceServer server = MockRestServiceServer.createServer(restTemplate);
        GeminiClient client = new GeminiClient(
                restTemplate, objectMapper, true, "dummy-test-key", "gemini-3.8-flash",
                "https://generativelanguage.googleapis.com/v1beta/models", 500, 0.2);

        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent"))
                .andRespond(withSuccess("{\"candidates\":[]}", MediaType.APPLICATION_JSON));

        assertTrue(client.generateStructuredSummary("prompt").isEmpty());
        server.verify();
    }

    @Test
    void rejectsMaxTokensIncompleteGeneration() {
        RestTemplate restTemplate = new RestTemplate();
        MockRestServiceServer server = MockRestServiceServer.createServer(restTemplate);
        GeminiClient client = new GeminiClient(
                restTemplate, objectMapper, true, "dummy-test-key", "gemini-3.8-flash",
                "https://generativelanguage.googleapis.com/v1beta/models", 500, 0.2);

        String maxTokensBody = """
                {
                  "candidates": [
                    {
                      "content": { "parts": [ { "text": "{\\"summary\\":\\"partial" } ] },
                      "finishReason": "MAX_TOKENS"
                    }
                  ]
                }
                """;
        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent"))
                .andRespond(withSuccess(maxTokensBody, MediaType.APPLICATION_JSON));

        assertTrue(client.generateStructuredSummary("prompt").isEmpty());
        server.verify();
    }
}
