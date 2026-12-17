import { apiClient } from './apiClient';
import type {
  CustomerRiskAlertDto,
  FraudPredictionDto,
  FraudPredictionStatusType,
  FraudSummaryDto,
  PageResponse,
} from '@/types/fraud';

export const fraudService = {
  async getPredictions(
    page = 0,
    size = 20,
    riskLevel?: string,
    status?: FraudPredictionStatusType
  ): Promise<PageResponse<FraudPredictionDto>> {
    const { data } = await apiClient.get<PageResponse<FraudPredictionDto>>('/fraud/predictions', {
      params: {
        page,
        size,
        riskLevel: riskLevel && riskLevel !== 'ALL' ? riskLevel : undefined,
        status: status || undefined,
      },
    });
    return data;
  },

  async getAlerts(page = 0, size = 20): Promise<PageResponse<FraudPredictionDto>> {
    const { data } = await apiClient.get<PageResponse<FraudPredictionDto>>('/fraud/alerts', {
      params: { page, size },
    });
    return data;
  },

  async getSummary(): Promise<FraudSummaryDto> {
    const { data } = await apiClient.get<FraudSummaryDto>('/fraud/summary');
    return data;
  },

  async getByTransactionId(transactionId: string): Promise<FraudPredictionDto> {
    const { data } = await apiClient.get<FraudPredictionDto>(
      `/fraud/transactions/${encodeURIComponent(transactionId)}`
    );
    return data;
  },

  async getMyAlerts(page = 0, size = 20): Promise<PageResponse<CustomerRiskAlertDto>> {
    const { data } = await apiClient.get<PageResponse<CustomerRiskAlertDto>>('/fraud/me/alerts', {
      params: { page, size },
    });
    return data;
  },
};
