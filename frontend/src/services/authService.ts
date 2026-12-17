import { apiClient } from './apiClient';
import type { LoginPayload, LoginResponse, RegisterPayload, UserProfile } from '@/types/auth';

export const authService = {
  async login(payload: LoginPayload): Promise<LoginResponse> {
    const { data } = await apiClient.post<LoginResponse>('/auth/login', payload, {
      withCredentials: true,
    });
    return data;
  },

  async refresh(): Promise<LoginResponse> {
    const { data } = await apiClient.post<LoginResponse>('/auth/refresh', undefined, {
      withCredentials: true,
    });
    return data;
  },

  async register(payload: RegisterPayload): Promise<UserProfile> {
    const { data } = await apiClient.post<UserProfile>('/auth/register', payload);
    return data;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout', undefined, { withCredentials: true });
  },

  async getCurrentUser(): Promise<UserProfile> {
    const { data } = await apiClient.get<UserProfile>('/auth/me');
    return data;
  },
};
