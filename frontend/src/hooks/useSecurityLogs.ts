import { useMutation, useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { securityService } from '@/services/securityService';
import type { ChangePasswordPayload, SecurityAuditQueryParams } from '@/types/security';

export function useSecurityLogs(params: SecurityAuditQueryParams) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['admin-security-audits', user?.id, params],
    queryFn: () => securityService.listSecurityAudits(params),
    enabled: user?.role === 'ADMIN',
    staleTime: 15_000,
  });
}

export function useSecurityLogsSummary(startDate?: string, endDate?: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['admin-security-summary', user?.id, startDate, endDate],
    queryFn: () => securityService.getSecurityAuditsSummary(startDate, endDate),
    enabled: user?.role === 'ADMIN',
    staleTime: 15_000,
  });
}

export function useProfileData() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['profile-me', user?.id],
    queryFn: () => securityService.getProfile(),
    enabled: Boolean(user),
    staleTime: 30_000,
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (payload: ChangePasswordPayload) => securityService.changePassword(payload),
  });
}
