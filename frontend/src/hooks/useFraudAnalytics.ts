import { useQuery } from '@tanstack/react-query';
import { analyticsService } from '@/services/analyticsService';
import { fraudService } from '@/services/fraudService';
import { useAuth } from './useAuth';
import type { FraudPredictionStatusType } from '@/types/fraud';

export function useCustomerSegments(startDate?: string, endDate?: string) {
  const { user } = useAuth();
  const allowed = Boolean(user && (user.role === 'ADMIN' || user.role === 'ANALYST'));

  return useQuery({
    queryKey: ['customer-segments', user?.role, startDate, endDate],
    queryFn: () => analyticsService.getCustomerSegments(startDate, endDate),
    enabled: allowed,
    retry: 1,
  });
}

export function useFraudOverview(startDate?: string, endDate?: string) {
  const { user } = useAuth();
  const allowed = Boolean(user && (user.role === 'ADMIN' || user.role === 'ANALYST'));

  return useQuery({
    queryKey: ['fraud-overview', user?.role, startDate, endDate],
    queryFn: () => analyticsService.getFraudOverview(startDate, endDate),
    enabled: allowed,
    retry: 1,
  });
}

export function useFraudTrends(startDate?: string, endDate?: string, interval = 'DAILY') {
  const { user } = useAuth();
  const allowed = Boolean(user && (user.role === 'ADMIN' || user.role === 'ANALYST'));

  return useQuery({
    queryKey: ['fraud-trends', user?.role, startDate, endDate, interval],
    queryFn: () => analyticsService.getFraudTrends(startDate, endDate, interval),
    enabled: allowed,
    retry: 1,
  });
}

export function useRiskDistribution(startDate?: string, endDate?: string) {
  const { user } = useAuth();
  const allowed = Boolean(user && (user.role === 'ADMIN' || user.role === 'ANALYST'));

  return useQuery({
    queryKey: ['fraud-risk-distribution', user?.role, startDate, endDate],
    queryFn: () => analyticsService.getRiskDistribution(startDate, endDate),
    enabled: allowed,
    retry: 1,
  });
}

export function useFraudPredictions(
  page = 0,
  size = 20,
  riskLevel?: string,
  status?: FraudPredictionStatusType
) {
  const { user } = useAuth();
  const allowed = Boolean(user && user.role === 'ADMIN');

  return useQuery({
    queryKey: ['fraud-predictions', user?.id, page, size, riskLevel, status],
    queryFn: () => fraudService.getPredictions(page, size, riskLevel, status),
    enabled: allowed,
    retry: 1,
  });
}

export function useMyRiskAlerts(page = 0, size = 20) {
  const { user } = useAuth();
  const allowed = Boolean(user && user.role === 'CUSTOMER');

  return useQuery({
    queryKey: ['my-risk-alerts', user?.id, page, size],
    queryFn: () => fraudService.getMyAlerts(page, size),
    enabled: allowed,
    retry: 1,
  });
}
