import { apiClient } from './apiClient';
import type {
  AdminUserDto,
  AdminUserMetricsDto,
  AdminUserQueryParams,
} from '@/types/admin';
import type { PageResponse } from '@/types/fraud';

export const adminService = {
  async listUsers(params: AdminUserQueryParams = {}): Promise<PageResponse<AdminUserDto>> {
    const query: Record<string, string | number | boolean> = {
      page: params.page ?? 0,
      size: params.size ?? 20,
      sortBy: params.sortBy ?? 'id',
      sortDir: params.sortDir ?? 'asc',
    };
    if (params.role && params.role !== 'ALL') {
      query.role = params.role;
    }
    if (params.enabled !== null && params.enabled !== undefined) {
      query.enabled = params.enabled;
    }
    if (params.search && params.search.trim().length > 0) {
      query.search = params.search.trim();
    }
    const response = await apiClient.get<PageResponse<AdminUserDto>>('/admin/users', {
      params: query,
    });
    return response.data;
  },

  async getUsersSummary(): Promise<AdminUserMetricsDto> {
    const response = await apiClient.get<AdminUserMetricsDto>('/admin/users/summary');
    return response.data;
  },

  async getUser(id: number): Promise<AdminUserDto> {
    const response = await apiClient.get<AdminUserDto>(`/admin/users/${id}`);
    return response.data;
  },

  async updateAccountStatus(id: number, enabled: boolean): Promise<AdminUserDto> {
    const response = await apiClient.patch<AdminUserDto>(`/admin/users/${id}/status`, {
      enabled,
    });
    return response.data;
  },
};
