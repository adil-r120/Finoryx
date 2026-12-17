import { apiClient } from './apiClient';
import type { BalanceResponse, UserProfile } from '@/types/auth';

export const profileService = {
  async getProfile(): Promise<UserProfile> {
    const { data } = await apiClient.get<UserProfile>('/profile');
    return data;
  },

  async getMyBalance(): Promise<BalanceResponse> {
    const { data } = await apiClient.get<BalanceResponse>('/accounts/me/balance');
    return data;
  },
};
