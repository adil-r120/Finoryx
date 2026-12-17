import { useQuery } from '@tanstack/react-query';
import { transactionService } from '@/services/transactionService';
import { useAuth } from './useAuth';

export function useTransactions(page = 0, size = 100) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const isCustomer = user?.role === 'CUSTOMER';

  return useQuery({
    queryKey: ['transactions', user?.role, user?.id, page, size],
    queryFn: () =>
      isAdmin
        ? transactionService.getAdminTransactionHistory(page, size)
        : transactionService.getMyTransactions(),
    enabled: Boolean(user && (isAdmin || isCustomer)),
    retry: 1,
  });
}
