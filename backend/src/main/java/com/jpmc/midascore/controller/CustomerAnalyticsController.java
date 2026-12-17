package com.jpmc.midascore.controller;

import com.jpmc.midascore.dto.analytics.CustomerActivityResponse;
import com.jpmc.midascore.dto.analytics.CustomerProfileResponse;
import com.jpmc.midascore.dto.analytics.CustomerRankingResponse;
import com.jpmc.midascore.dto.analytics.CustomerRankingResponse.RankedCustomer;
import com.jpmc.midascore.entity.UserRole;
import com.jpmc.midascore.security.AccountAccessService;
import com.jpmc.midascore.security.AuthenticatedUser;
import com.jpmc.midascore.service.CustomerAnalyticsService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/analytics/customers")
@CrossOrigin(origins = {"http://localhost:33400", "http://127.0.0.1:33400"})
public class CustomerAnalyticsController {

    private final CustomerAnalyticsService customerAnalyticsService;
    private final AccountAccessService accountAccessService;

    public CustomerAnalyticsController(
            CustomerAnalyticsService customerAnalyticsService,
            AccountAccessService accountAccessService) {
        this.customerAnalyticsService = customerAnalyticsService;
        this.accountAccessService = accountAccessService;
    }

    @GetMapping("/{userId}/profile")
    public CustomerProfileResponse getCustomerProfile(
            @PathVariable Long userId,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        accountAccessService.requireOwnedAccountId(userId);
        return customerAnalyticsService.getCustomerProfile(userId, startDate, endDate);
    }

    @GetMapping("/{userId}/cash-flow")
    public CustomerActivityResponse getCustomerCashFlow(
            @PathVariable Long userId,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(defaultValue = "DAILY") String interval) {
        accountAccessService.requireOwnedAccountId(userId);
        return customerAnalyticsService.getCustomerCashFlow(userId, startDate, endDate, interval);
    }

    @GetMapping("/segments")
    public CustomerActivityResponse getCustomerSegments(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        return customerAnalyticsService.getCustomerSegments(startDate, endDate);
    }

    @GetMapping("/top")
    public CustomerRankingResponse getTopCustomers(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(defaultValue = "5") Integer limit,
            @RequestParam(defaultValue = "TOTAL_SENT") String sortBy) {
        CustomerRankingResponse ranking = customerAnalyticsService.getTopCustomers(startDate, endDate, limit, sortBy);
        AuthenticatedUser caller = accountAccessService.requireAuthenticatedUser();
        if (caller.role() == UserRole.ANALYST) {
            List<RankedCustomer> pseudonymized = ranking.customers().stream()
                    .map(c -> new RankedCustomer(
                            c.rank(), c.customerId(), "Customer #" + c.customerId(),
                            c.totalSent(), c.totalReceived(), c.transactionCount(), c.totalIncentives()))
                    .toList();
            return new CustomerRankingResponse(
                    ranking.startDate(), ranking.endDate(), ranking.timezone(),
                    ranking.sortBy(), ranking.limit(), pseudonymized);
        }
        return ranking;
    }
}
