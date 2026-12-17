import { useQuery } from '@tanstack/react-query';
import { accountService } from '@/services/accountService';
import { useAuth } from './useAuth';

export function useAccountBalance() {
  const { user } = useAuth();
  const enabled = Boolean(user && user.role === 'CUSTOMER' && user.financialAccountId !== null);

  return useQuery({
    queryKey: ['account-balance', user?.id],
    queryFn: () => accountService.getMyBalance(),
    enabled,
    retry: 1,
  });
}
