import { apiClient } from './apiClient';
import type { AccountBalance } from '@/types/account';

export const accountService = {
  async getMyBalance(): Promise<AccountBalance> {
    const { data } = await apiClient.get<AccountBalance>('/accounts/me/balance');
    return data;
  },
};
