package com.jpmc.midascore.component;

import com.jpmc.midascore.foundation.Incentive;
import com.jpmc.midascore.foundation.Transaction;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Component
public class IncentiveClient {
    private static final Logger logger = LoggerFactory.getLogger(IncentiveClient.class);
    public static final BigDecimal DEFAULT_INCENTIVE_AMOUNT = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

    private final RestTemplate restTemplate;
    private final String incentiveApiUrl;

    public IncentiveClient(
            RestTemplate restTemplate,
            @Value("${services.incentive-api.url:http://localhost:8080/incentive}") String incentiveApiUrl) {
        this.restTemplate = restTemplate;
        this.incentiveApiUrl = incentiveApiUrl;
    }

    /**
     * Queries the external Incentive microservice and normalizes the reward to 2 decimal places (HALF_UP).
     * Falls back to 0.00 on network errors, timeouts, non-2xx responses, or invalid/negative amounts.
     */
    public BigDecimal calculateIncentive(Transaction transaction) {
        try {
            ResponseEntity<Incentive> response = restTemplate.postForEntity(incentiveApiUrl, transaction, Incentive.class);
            if (!response.getStatusCode().is2xxSuccessful() || response.getBody() == null) {
                logger.warn("Incentive API at {} returned invalid status/body ({}), applying 0.00 fallback",
                        incentiveApiUrl, response.getStatusCode());
                return DEFAULT_INCENTIVE_AMOUNT;
            }

            float rawAmount = response.getBody().getAmount();
            if (Float.isNaN(rawAmount) || Float.isInfinite(rawAmount) || rawAmount < 0.0f) {
                logger.warn("Incentive API returned invalid amount {}, applying 0.00 fallback", rawAmount);
                return DEFAULT_INCENTIVE_AMOUNT;
            }

            return new BigDecimal(Float.toString(rawAmount)).setScale(2, RoundingMode.HALF_UP);
        } catch (RestClientException e) {
            logger.warn("Incentive API unavailable at {} ({}), applying 0.00 fallback",
                    incentiveApiUrl, e.getMessage());
        } catch (Exception e) {
            logger.error("Unexpected error querying Incentive API at {}, applying 0.00 fallback",
                    incentiveApiUrl, e);
        }
        return DEFAULT_INCENTIVE_AMOUNT;
    }
}
