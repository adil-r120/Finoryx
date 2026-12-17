export type UserRole = 'ADMIN' | 'CUSTOMER' | 'ANALYST';

export interface AuthenticatedUserSummary {
  id: number;
  username: string;
  role: UserRole;
  financialAccountId: number | null;
}

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  enabled: boolean;
  financialAccountId: number | null;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface LoginPayload {
  identifier: string;
  password: string;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: AuthenticatedUserSummary;
}

export interface BalanceResponse {
  amount: number;
}
