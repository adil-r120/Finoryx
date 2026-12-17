import { useQuery } from '@tanstack/react-query';
import { analyticsService } from '@/services/analyticsService';
import { useAuth } from './useAuth';

export function useCashFlow(startDate?: string, endDate?: string, interval = 'DAILY') {
  const { user } = useAuth();
  const accountId = user?.financialAccountId;

  return useQuery({
    queryKey: ['customer-cash-flow', user?.id, accountId, startDate, endDate, interval],
    queryFn: () => analyticsService.getCustomerCashFlow(accountId!, startDate, endDate, interval),
    enabled: Boolean(user && user.role === 'CUSTOMER' && accountId !== null),
    retry: 1,
  });
}
