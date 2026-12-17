package com.jpmc.midascore.client;

import com.jpmc.midascore.dto.FraudPredictionRequest;
import com.jpmc.midascore.dto.FraudPredictionResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;
import java.util.Optional;

@Component
public class FraudDetectionClient {
    private static final Logger logger = LoggerFactory.getLogger(FraudDetectionClient.class);

    private final RestTemplate restTemplate;
    private final String serviceUrl;

    @org.springframework.beans.factory.annotation.Autowired
    public FraudDetectionClient(
            RestTemplateBuilder builder,
            @Value("${fraud.detection.service-url:http://127.0.0.1:8000}") String serviceUrl,
            @Value("${fraud.detection.connect-timeout-ms:1000}") long connectTimeoutMs,
            @Value("${fraud.detection.read-timeout-ms:2000}") long readTimeoutMs) {
        this(
                builder
                        .setConnectTimeout(Duration.ofMillis(connectTimeoutMs))
                        .setReadTimeout(Duration.ofMillis(readTimeoutMs))
                        .build(),
                serviceUrl
        );
    }

    public FraudDetectionClient(RestTemplate restTemplate, String serviceUrl) {
        this.restTemplate = restTemplate;
        this.serviceUrl = serviceUrl;
    }

    public Optional<FraudPredictionResponse> predict(FraudPredictionRequest request) {
        String endpoint = serviceUrl + "/predict";
        try {
            ResponseEntity<FraudPredictionResponse> response =
                    restTemplate.postForEntity(endpoint, request, FraudPredictionResponse.class);
            if (!response.getStatusCode().is2xxSuccessful() || response.getBody() == null) {
                logger.warn("Fraud Detection API at {} returned invalid status/body ({})",
                        endpoint, response.getStatusCode());
                return Optional.empty();
            }

            FraudPredictionResponse body = response.getBody();
            Double score = body.getRiskScore();
            if (score == null || Double.isNaN(score) || Double.isInfinite(score) || score < 0.0 || score > 1.0) {
                logger.warn("Fraud Detection API returned invalid riskScore={}", score);
                return Optional.empty();
            }
            if (body.getRiskLevel() == null || body.getSuspicious() == null) {
                logger.warn("Fraud Detection API returned incomplete prediction fields");
                return Optional.empty();
            }
            return Optional.of(body);
        } catch (RestClientException e) {
            logger.warn("Fraud Detection API unavailable at {} ({})", endpoint, e.getMessage());
        } catch (Exception e) {
            logger.error("Unexpected error calling Fraud Detection API at {}", endpoint, e);
        }
        return Optional.empty();
    }
}
