export interface SecurityAuditDto {
  id: number;
  userId: number | null;
  username: string | null;
  eventType: string;
  timestamp: string;
  outcome: string;
  reasonCode: string | null;
}

export interface DailySecurityActivityDto {
  date: string;
  successCount: number;
  failedCount: number;
}

export interface SecurityAuditSummaryDto {
  totalEvents: number;
  loginSuccessCount: number;
  loginFailedCount: number;
  accessDeniedCount: number;
  accountStatusChangeCount: number;
  passwordChangedCount: number;
  logoutCount: number;
  dailyActivity: DailySecurityActivityDto[];
}

export interface SecurityAuditQueryParams {
  page?: number;
  size?: number;
  eventType?: string;
  outcome?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}
