package com.jpmc.midascore.controller;

import com.jpmc.midascore.dto.analytics.BusinessInsightsResponse;
import com.jpmc.midascore.dto.analytics.BusinessOverviewResponse;
import com.jpmc.midascore.dto.analytics.CustomerInsightsResponse;
import com.jpmc.midascore.dto.analytics.FinancialComparisonResponse;
import com.jpmc.midascore.dto.analytics.FinancialOverviewResponse;
import com.jpmc.midascore.dto.analytics.FraudAnalyticsResponse;
import com.jpmc.midascore.dto.analytics.ModelPerformanceResponse;
import com.jpmc.midascore.dto.analytics.TransactionPatternsResponse;
import com.jpmc.midascore.dto.analytics.TransactionStatusResponse;
import com.jpmc.midascore.dto.analytics.TransactionStatusResponse.RejectionCategory;
import com.jpmc.midascore.dto.analytics.TransactionTrendResponse;
import com.jpmc.midascore.service.CustomerAnalyticsService;
import com.jpmc.midascore.service.FinancialAnalyticsService;
import com.jpmc.midascore.service.FraudAnalyticsService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/analytics")
@CrossOrigin(origins = {"http://localhost:33400", "http://127.0.0.1:33400"})
public class AnalyticsController {

    private final FinancialAnalyticsService financialAnalyticsService;
    private final FraudAnalyticsService fraudAnalyticsService;
    private final CustomerAnalyticsService customerAnalyticsService;

    public AnalyticsController(
            FinancialAnalyticsService financialAnalyticsService,
            FraudAnalyticsService fraudAnalyticsService,
            CustomerAnalyticsService customerAnalyticsService) {
        this.financialAnalyticsService = financialAnalyticsService;
        this.fraudAnalyticsService = fraudAnalyticsService;
        this.customerAnalyticsService = customerAnalyticsService;
    }

    @GetMapping("/overview")
    public FinancialOverviewResponse getFinancialOverview(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        return financialAnalyticsService.getFinancialOverview(startDate, endDate);
    }

    @GetMapping("/transactions/trends")
    public TransactionTrendResponse getTransactionTrends(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(defaultValue = "DAILY") String interval) {
        return financialAnalyticsService.getTransactionTrends(startDate, endDate, interval);
    }

    @GetMapping("/transactions/status")
    public TransactionStatusResponse getTransactionStatus(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        return financialAnalyticsService.getTransactionStatus(startDate, endDate);
    }

    @GetMapping("/transactions/rejection-reasons")
    public List<RejectionCategory> getRejectionReasons(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        return financialAnalyticsService.getRejectionReasons(startDate, endDate);
    }

    @GetMapping("/fraud/overview")
    public FraudAnalyticsResponse getFraudOverview(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        return fraudAnalyticsService.getFraudOverview(startDate, endDate);
    }

    @GetMapping("/fraud/trends")
    public FraudAnalyticsResponse getFraudTrends(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(defaultValue = "DAILY") String interval) {
        return fraudAnalyticsService.getFraudTrends(startDate, endDate, interval);
    }

    @GetMapping("/fraud/risk-distribution")
    public FraudAnalyticsResponse getRiskDistribution(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {
        return fraudAnalyticsService.getRiskDistribution(startDate, endDate);
    }

    @GetMapping("/comparison")
    public FinancialComparisonResponse getComparison(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(defaultValue = "PREVIOUS_PERIOD") String comparisonType,
            @RequestParam(required = false) String preset) {
        return financialAnalyticsService.getFinancialComparison(startDate, endDate, comparisonType, preset);
    }

    @GetMapping("/business-overview")
    public BusinessOverviewResponse getBusinessOverview(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false) String preset) {
        return financialAnalyticsService.getBusinessOverview(startDate, endDate, preset);
    }

    @GetMapping("/transaction-patterns")
    public TransactionPatternsResponse getTransactionPatterns(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false) String preset) {
        return financialAnalyticsService.getTransactionPatterns(startDate, endDate, preset);
    }

    @GetMapping("/customer-insights")
    public CustomerInsightsResponse getCustomerInsights(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false) String preset) {
        return customerAnalyticsService.getCustomerInsights(startDate, endDate, preset);
    }

    @GetMapping("/model-performance")
    public ModelPerformanceResponse getModelPerformance() {
        return financialAnalyticsService.getModelPerformance();
    }

    @GetMapping("/business-insights")
    public BusinessInsightsResponse getBusinessInsights(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false) String preset) {
        return financialAnalyticsService.getBusinessInsights(startDate, endDate, preset);
    }
}
