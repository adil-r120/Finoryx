package com.jpmc.midascore.service;

import com.jpmc.midascore.client.FraudDetectionClient;
import com.jpmc.midascore.dto.FraudPredictionRequest;
import com.jpmc.midascore.dto.FraudPredictionResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.net.SocketTimeoutException;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class FraudDetectionClientTest {

    private static final String BASE_URL = "http://127.0.0.1:8000";

    private MockRestServiceServer mockServer;
    private FraudDetectionClient client;

    @BeforeEach
    void setUp() {
        RestTemplate restTemplate = new RestTemplate();
        mockServer = MockRestServiceServer.createServer(restTemplate);
        client = new FraudDetectionClient(restTemplate, BASE_URL);
    }

    @Test
    void predict_validSuspiciousResponse_returnsParsedResult() {
        mockServer.expect(requestTo(BASE_URL + "/predict"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withSuccess(
                        "{\"riskScore\":0.82,\"riskLevel\":\"HIGH\",\"suspicious\":true,\"modelVersion\":\"1.0.0\",\"riskIndicators\":[]}",
                        MediaType.APPLICATION_JSON));

        Optional<FraudPredictionResponse> res = client.predict(
                new FraudPredictionRequest(new BigDecimal("25000.00"), "TRANSFER", 12));
        assertTrue(res.isPresent());
        assertEquals(0.82, res.get().getRiskScore());
        assertEquals("HIGH", res.get().getRiskLevel());
        assertTrue(res.get().getSuspicious());
    }

    @Test
    void predict_unavailableOrTimeout_returnsEmpty() {
        mockServer.expect(requestTo(BASE_URL + "/predict"))
                .andRespond(req -> { throw new RestClientException("Connection refused"); });
        assertTrue(client.predict(new FraudPredictionRequest(new BigDecimal("100.00"), "TRANSFER", 1)).isEmpty());

        mockServer.reset();
        mockServer.expect(requestTo(BASE_URL + "/predict"))
                .andRespond(req -> { throw new ResourceAccessException("Read timed out", new SocketTimeoutException()); });
        assertTrue(client.predict(new FraudPredictionRequest(new BigDecimal("100.00"), "TRANSFER", 1)).isEmpty());
    }

    @Test
    void predict_invalidScoreOrErrorStatus_returnsEmpty() {
        mockServer.expect(requestTo(BASE_URL + "/predict"))
                .andRespond(withSuccess("{\"riskScore\":1.5,\"riskLevel\":\"HIGH\",\"suspicious\":true}", MediaType.APPLICATION_JSON));
        assertTrue(client.predict(new FraudPredictionRequest(new BigDecimal("100.00"), "TRANSFER", 1)).isEmpty());

        mockServer.reset();
        mockServer.expect(requestTo(BASE_URL + "/predict"))
                .andRespond(withStatus(HttpStatus.SERVICE_UNAVAILABLE));
        assertTrue(client.predict(new FraudPredictionRequest(new BigDecimal("100.00"), "TRANSFER", 1)).isEmpty());
    }
}
