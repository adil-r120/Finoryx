package com.jpmc.midascore.service;

import com.jpmc.midascore.component.IncentiveClient;
import com.jpmc.midascore.foundation.Transaction;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.net.SocketTimeoutException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class IncentiveClientTest {

    private static final String URL = "http://localhost:8080/incentive";

    private RestTemplate restTemplate;
    private MockRestServiceServer mockServer;
    private IncentiveClient incentiveClient;

    @BeforeEach
    void setUp() {
        restTemplate = new RestTemplate();
        mockServer = MockRestServiceServer.createServer(restTemplate);
        incentiveClient = new IncentiveClient(restTemplate, URL);
    }

    @Test
    void calculateIncentive_validResponse_roundsHalfUp() {
        mockServer.expect(requestTo(URL))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withSuccess("{\"amount\": 10.125}", MediaType.APPLICATION_JSON));

        BigDecimal result = incentiveClient.calculateIncentive(new Transaction(1L, 2L, 100.0f));
        assertEquals(new BigDecimal("10.13"), result);
        mockServer.verify();
    }

    @Test
    void calculateIncentive_serviceUnavailable_fallsBackToZero() {
        mockServer.expect(requestTo(URL))
                .andRespond(request -> {
                    throw new RestClientException("Connection refused");
                });

        BigDecimal result = incentiveClient.calculateIncentive(new Transaction(1L, 2L, 100.0f));
        assertEquals(new BigDecimal("0.00"), result);
    }

    @Test
    void calculateIncentive_timeout_fallsBackToZero() {
        mockServer.expect(requestTo(URL))
                .andRespond(request -> {
                    throw new ResourceAccessException("Read timed out", new SocketTimeoutException());
                });

        BigDecimal result = incentiveClient.calculateIncentive(new Transaction(1L, 2L, 100.0f));
        assertEquals(new BigDecimal("0.00"), result);
    }

    @Test
    void calculateIncentive_errorStatusOrNullBody_fallsBackToZero() {
        mockServer.expect(requestTo(URL))
                .andRespond(withStatus(HttpStatus.INTERNAL_SERVER_ERROR));

        assertEquals(new BigDecimal("0.00"),
                incentiveClient.calculateIncentive(new Transaction(1L, 2L, 100.0f)));

        mockServer.reset();
        mockServer.expect(requestTo(URL))
                .andRespond(withSuccess("", MediaType.APPLICATION_JSON));

        assertEquals(new BigDecimal("0.00"),
                incentiveClient.calculateIncentive(new Transaction(1L, 2L, 100.0f)));
    }

    @Test
    void calculateIncentive_negativeAmount_fallsBackToZero() {
        mockServer.expect(requestTo(URL))
                .andRespond(withSuccess("{\"amount\": -5.00}", MediaType.APPLICATION_JSON));

        assertEquals(new BigDecimal("0.00"),
                incentiveClient.calculateIncentive(new Transaction(1L, 2L, 100.0f)));
    }

    @Test
    void calculateIncentive_malformedJson_fallsBackToZero() {
        mockServer.expect(requestTo(URL))
                .andRespond(withSuccess("{invalid-json", MediaType.APPLICATION_JSON));

        assertEquals(new BigDecimal("0.00"),
                incentiveClient.calculateIncentive(new Transaction(1L, 2L, 100.0f)));
    }
}
