import { apiClient } from './apiClient';
import type {
  ChangePasswordPayload,
  SecurityAuditDto,
  SecurityAuditQueryParams,
  SecurityAuditSummaryDto,
} from '@/types/security';
import type { PageResponse } from '@/types/fraud';
import type { UserProfile } from '@/types/auth';

export const securityService = {
  async listSecurityAudits(
    params: SecurityAuditQueryParams = {}
  ): Promise<PageResponse<SecurityAuditDto>> {
    const query: Record<string, string | number> = {
      page: params.page ?? 0,
      size: params.size ?? 20,
    };
    if (params.eventType && params.eventType !== 'ALL') {
      query.eventType = params.eventType;
    }
    if (params.outcome && params.outcome !== 'ALL') {
      query.outcome = params.outcome;
    }
    if (params.search && params.search.trim().length > 0) {
      query.search = params.search.trim();
    }
    if (params.startDate) {
      query.startDate = params.startDate;
    }
    if (params.endDate) {
      query.endDate = params.endDate;
    }
    const response = await apiClient.get<PageResponse<SecurityAuditDto>>(
      '/admin/security-audits',
      { params: query }
    );
    return response.data;
  },

  async getSecurityAuditsSummary(
    startDate?: string,
    endDate?: string
  ): Promise<SecurityAuditSummaryDto> {
    const query: Record<string, string> = {};
    if (startDate) query.startDate = startDate;
    if (endDate) query.endDate = endDate;
    const response = await apiClient.get<SecurityAuditSummaryDto>(
      '/admin/security-audits/summary',
      { params: query }
    );
    return response.data;
  },

  async getProfile(): Promise<UserProfile> {
    const response = await apiClient.get<UserProfile>('/profile');
    return response.data;
  },

  async changePassword(payload: ChangePasswordPayload): Promise<{ message: string }> {
    const response = await apiClient.put<{ message: string }>('/profile/password', payload);
    return response.data;
  },
};
