import type { UserRole } from './auth';

export interface AdminUserDto {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  enabled: boolean;
  financialAccountId: number | null;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AdminUserMetricsDto {
  totalUsers: number;
  activeUsers: number;
  disabledUsers: number;
  customerCount: number;
  adminCount: number;
  analystCount: number;
}

export interface AdminUserQueryParams {
  page?: number;
  size?: number;
  role?: string;
  enabled?: boolean | null;
  search?: string;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}
