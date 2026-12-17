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
  privileges?: string[];
}

export const ROLE_PRIVILEGE_LABELS: Record<string, string> = {
  PLATFORM_ANALYTICS_VIEW: 'View platform financial analytics & KPIs',
  CUSTOMER_360_VIEW: 'Inspect Customer 360 profiles & transaction history',
  FRAUD_MONITORING_ADMIN: 'Manage fraud predictions & ML model performance',
  USER_MANAGEMENT: 'Manage user accounts & activation status',
  SECURITY_AUDIT_VIEW: 'Inspect security audit logs',
  REPORT_EXPORT: 'Download platform/aggregate PDF & CSV reports',
  AGGREGATE_ANALYTICS_VIEW: 'View aggregate financial analytics & KPIs',
  PSEUDONYMIZED_INSIGHTS_VIEW: 'View customer segments & pseudonymized rankings',
  FRAUD_MONITORING_VIEW: 'Monitor aggregate fraud trends & ML performance',
  OWN_ACCOUNT_VIEW: 'View own financial balance & account details',
  OWN_TRANSFERS_EXECUTE: 'Submit transfers & view own transaction history',
  OWN_ANALYTICS_VIEW: 'View personal financial analytics & risk alerts',
  OWN_REPORTS_EXPORT: 'Download personal account statements & summaries',
  AI_ASSISTANT_USE: 'Use Finoryx AI financial assistant',
};

export const ROLE_PRIVILEGES_BY_ROLE: Record<UserRole, string[]> = {
  ADMIN: [
    'PLATFORM_ANALYTICS_VIEW',
    'CUSTOMER_360_VIEW',
    'FRAUD_MONITORING_ADMIN',
    'USER_MANAGEMENT',
    'SECURITY_AUDIT_VIEW',
    'REPORT_EXPORT',
    'AI_ASSISTANT_USE',
  ],
  ANALYST: [
    'AGGREGATE_ANALYTICS_VIEW',
    'PSEUDONYMIZED_INSIGHTS_VIEW',
    'FRAUD_MONITORING_VIEW',
    'REPORT_EXPORT',
    'AI_ASSISTANT_USE',
  ],
  CUSTOMER: [
    'OWN_ACCOUNT_VIEW',
    'OWN_TRANSFERS_EXECUTE',
    'OWN_ANALYTICS_VIEW',
    'OWN_REPORTS_EXPORT',
    'AI_ASSISTANT_USE',
  ],
};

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
