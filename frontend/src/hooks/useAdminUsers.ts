import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { adminService } from '@/services/adminService';
import type { AdminUserQueryParams } from '@/types/admin';

export function useAdminUsers(params: AdminUserQueryParams) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['admin-users', user?.id, params],
    queryFn: () => adminService.listUsers(params),
    enabled: user?.role === 'ADMIN',
    staleTime: 15_000,
  });
}

export function useAdminUsersSummary() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['admin-users-summary', user?.id],
    queryFn: () => adminService.getUsersSummary(),
    enabled: user?.role === 'ADMIN',
    staleTime: 15_000,
  });
}

export function useAccountStatusMutation() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, enabled }: { id: number; enabled: boolean }) =>
      adminService.updateAccountStatus(id, enabled),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-users', user?.id] });
      void queryClient.invalidateQueries({ queryKey: ['admin-users-summary', user?.id] });
    },
  });
}
