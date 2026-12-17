import { useQuery } from '@tanstack/react-query';
import { analyticsService } from '@/services/analyticsService';
import { useAuth } from './useAuth';

export function useCustomerProfileAnalytics(startDate?: string, endDate?: string) {
  const { user } = useAuth();
  const accountId = user?.financialAccountId;

  return useQuery({
    queryKey: ['customer-profile', user?.id, accountId, startDate, endDate],
    queryFn: () => analyticsService.getCustomerProfile(accountId!, startDate, endDate),
    enabled: Boolean(user && user.role === 'CUSTOMER' && accountId !== null),
    retry: 1,
  });
}

export function useFinancialOverview(startDate?: string, endDate?: string) {
  const { user } = useAuth();
  const allowed = Boolean(user && (user.role === 'ADMIN' || user.role === 'ANALYST'));

  return useQuery({
    queryKey: ['financial-overview', user?.role, startDate, endDate],
    queryFn: () => analyticsService.getPlatformOverview(startDate, endDate),
    enabled: allowed,
    retry: 1,
  });
}

export function useBusinessOverview(startDate?: string, endDate?: string) {
  const { user } = useAuth();
  const allowed = Boolean(user && (user.role === 'ADMIN' || user.role === 'ANALYST'));

  return useQuery({
    queryKey: ['business-overview', user?.role, startDate, endDate],
    queryFn: () => analyticsService.getBusinessOverview(startDate, endDate),
    enabled: allowed,
    staleTime: 60_000,
    retry: 1,
  });
}

export function useTransactionPatterns(startDate?: string, endDate?: string) {
  const { user } = useAuth();
  const allowed = Boolean(user && (user.role === 'ADMIN' || user.role === 'ANALYST'));

  return useQuery({
    queryKey: ['transaction-patterns', user?.role, startDate, endDate],
    queryFn: () => analyticsService.getTransactionPatterns(startDate, endDate),
    enabled: allowed,
    staleTime: 60_000,
    retry: 1,
  });
}

export function useCustomerInsights(startDate?: string, endDate?: string) {
  const { user } = useAuth();
  const allowed = Boolean(user && (user.role === 'ADMIN' || user.role === 'ANALYST'));

  return useQuery({
    queryKey: ['customer-insights', user?.role, startDate, endDate],
    queryFn: () => analyticsService.getCustomerInsights(startDate, endDate),
    enabled: allowed,
    staleTime: 60_000,
    retry: 1,
  });
}

export function useBusinessInsights(startDate?: string, endDate?: string) {
  const { user } = useAuth();
  const allowed = Boolean(user && (user.role === 'ADMIN' || user.role === 'ANALYST'));

  return useQuery({
    queryKey: ['business-insights', user?.role, startDate, endDate],
    queryFn: () => analyticsService.getBusinessInsights(startDate, endDate),
    enabled: allowed,
    staleTime: 60_000,
    retry: 1,
  });
}

export function useModelPerformance() {
  const { user } = useAuth();
  const allowed = Boolean(user && (user.role === 'ADMIN' || user.role === 'ANALYST'));

  return useQuery({
    queryKey: ['model-performance', user?.role],
    queryFn: () => analyticsService.getModelPerformance(),
    enabled: allowed,
    staleTime: 5 * 60_000,
    retry: 1,
  });
}
