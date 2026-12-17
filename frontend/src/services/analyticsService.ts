import { apiClient } from './apiClient';
import type {
  BusinessInsightsDto,
  BusinessOverviewDto,
  CustomerCashFlowResponse,
  CustomerInsightsDto,
  CustomerProfileAnalytics,
  CustomerRankingResponse,
  FinancialComparisonDto,
  FinancialOverviewDto,
  FraudAnalyticsOverviewDto,
  ModelPerformanceDto,
  RejectionCategoryDto,
  TransactionPatternsDto,
  TransactionStatusDto,
  TransactionTrendDto,
} from '@/types/analytics';
import type { DirectoryUserDto } from '@/types/customer';

export const analyticsService = {
  async getCustomerProfile(
    userId: number,
    startDate?: string,
    endDate?: string
  ): Promise<CustomerProfileAnalytics> {
    const { data } = await apiClient.get<CustomerProfileAnalytics>(
      `/analytics/customers/${userId}/profile`,
      { params: { startDate, endDate } }
    );
    return data;
  },

  async getCustomerCashFlow(
    userId: number,
    startDate?: string,
    endDate?: string,
    interval = 'DAILY'
  ): Promise<CustomerCashFlowResponse> {
    const { data } = await apiClient.get<CustomerCashFlowResponse>(
      `/analytics/customers/${userId}/cash-flow`,
      { params: { startDate, endDate, interval } }
    );
    return data;
  },

  async getCustomerSegments(startDate?: string, endDate?: string): Promise<CustomerCashFlowResponse> {
    const { data } = await apiClient.get<CustomerCashFlowResponse>('/analytics/customers/segments', {
      params: { startDate, endDate },
    });
    return data;
  },

  async getTopCustomers(
    startDate?: string,
    endDate?: string,
    limit = 50,
    sortBy = 'TOTAL_SENT'
  ): Promise<CustomerRankingResponse> {
    const { data } = await apiClient.get<CustomerRankingResponse>('/analytics/customers/top', {
      params: { startDate, endDate, limit, sortBy },
    });
    return data;
  },

  async getDirectoryUsers(): Promise<DirectoryUserDto[]> {
    const { data } = await apiClient.get<DirectoryUserDto[]>('/users');
    return data;
  },

  async getPlatformOverview(startDate?: string, endDate?: string): Promise<FinancialOverviewDto> {
    const { data } = await apiClient.get<FinancialOverviewDto>('/analytics/overview', {
      params: { startDate, endDate },
    });
    return data;
  },

  async getTransactionTrends(
    startDate?: string,
    endDate?: string,
    interval = 'DAILY'
  ): Promise<TransactionTrendDto> {
    const { data } = await apiClient.get<TransactionTrendDto>('/analytics/transactions/trends', {
      params: { startDate, endDate, interval },
    });
    return data;
  },

  async getTransactionStatus(startDate?: string, endDate?: string): Promise<TransactionStatusDto> {
    const { data } = await apiClient.get<TransactionStatusDto>('/analytics/transactions/status', {
      params: { startDate, endDate },
    });
    return data;
  },

  async getRejectionReasons(startDate?: string, endDate?: string): Promise<RejectionCategoryDto[]> {
    const { data } = await apiClient.get<RejectionCategoryDto[]>(
      '/analytics/transactions/rejection-reasons',
      { params: { startDate, endDate } }
    );
    return data;
  },

  async getComparison(startDate?: string, endDate?: string): Promise<FinancialComparisonDto> {
    const { data } = await apiClient.get<FinancialComparisonDto>('/analytics/comparison', {
      params: { startDate, endDate, comparisonType: 'PREVIOUS_PERIOD' },
    });
    const list = data.comparisons ?? [];
    const valMetric = list.find((m) => m.metric === 'TRANSACTION_VALUE');
    const cntMetric = list.find((m) => m.metric === 'TRANSACTION_COUNT');
    return {
      ...data,
      currentValue: data.currentValue ?? valMetric?.currentValue ?? 0,
      previousValue: data.previousValue ?? valMetric?.previousValue ?? 0,
      valueChangePercentage:
        data.valueChangePercentage !== undefined
          ? data.valueChangePercentage
          : (valMetric?.percentageChange ?? null),
      currentCount: data.currentCount ?? cntMetric?.currentValue ?? 0,
      previousCount: data.previousCount ?? cntMetric?.previousValue ?? 0,
      countChangePercentage:
        data.countChangePercentage !== undefined
          ? data.countChangePercentage
          : (cntMetric?.percentageChange ?? null),
    };
  },

  async getBusinessOverview(
    startDate?: string,
    endDate?: string,
    preset?: string
  ): Promise<BusinessOverviewDto> {
    const { data } = await apiClient.get<BusinessOverviewDto>('/analytics/business-overview', {
      params: { startDate, endDate, preset },
    });
    return data;
  },

  async getTransactionPatterns(
    startDate?: string,
    endDate?: string,
    preset?: string
  ): Promise<TransactionPatternsDto> {
    const { data } = await apiClient.get<TransactionPatternsDto>('/analytics/transaction-patterns', {
      params: { startDate, endDate, preset },
    });
    return data;
  },

  async getCustomerInsights(
    startDate?: string,
    endDate?: string,
    preset?: string
  ): Promise<CustomerInsightsDto> {
    const { data } = await apiClient.get<CustomerInsightsDto>('/analytics/customer-insights', {
      params: { startDate, endDate, preset },
    });
    return data;
  },

  async getModelPerformance(): Promise<ModelPerformanceDto> {
    const { data } = await apiClient.get<ModelPerformanceDto>('/analytics/model-performance');
    return data;
  },

  async getBusinessInsights(
    startDate?: string,
    endDate?: string,
    preset?: string
  ): Promise<BusinessInsightsDto> {
    const { data } = await apiClient.get<BusinessInsightsDto>('/analytics/business-insights', {
      params: { startDate, endDate, preset },
    });
    return data;
  },

  async getFraudOverview(startDate?: string, endDate?: string): Promise<FraudAnalyticsOverviewDto> {
    const { data } = await apiClient.get<FraudAnalyticsOverviewDto>('/analytics/fraud/overview', {
      params: { startDate, endDate },
    });
    return data;
  },

  async getFraudTrends(
    startDate?: string,
    endDate?: string,
    interval = 'DAILY'
  ): Promise<FraudAnalyticsOverviewDto> {
    const { data } = await apiClient.get<FraudAnalyticsOverviewDto>('/analytics/fraud/trends', {
      params: { startDate, endDate, interval },
    });
    return data;
  },

  async getRiskDistribution(startDate?: string, endDate?: string): Promise<FraudAnalyticsOverviewDto> {
    const { data } = await apiClient.get<FraudAnalyticsOverviewDto>(
      '/analytics/fraud/risk-distribution',
      { params: { startDate, endDate } }
    );
    return data;
  },
};
