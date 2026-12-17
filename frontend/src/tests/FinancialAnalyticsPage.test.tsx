import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthContext, type AuthContextValue } from '@/context/authContextValue';
import { FinancialAnalyticsPage } from '@/pages/analytics/FinancialAnalyticsPage';
import { analyticsService } from '@/services/analyticsService';

vi.mock('@/services/analyticsService', () => ({
  analyticsService: {
    getPlatformOverview: vi.fn(),
    getBusinessOverview: vi.fn(),
    getTransactionPatterns: vi.fn(),
    getBusinessInsights: vi.fn(),
    getCustomerInsights: vi.fn(),
    getCustomerSegments: vi.fn(),
    getTransactionTrends: vi.fn(),
    getTransactionStatus: vi.fn(),
    getRejectionReasons: vi.fn(),
    getComparison: vi.fn(),
    getCustomerProfile: vi.fn(),
    getCustomerCashFlow: vi.fn(),
  },
}));

describe('FinancialAnalyticsPage', () => {
  it('renders platform analytics KPIs and comparison for ANALYST', async () => {
    vi.mocked(analyticsService.getPlatformOverview).mockResolvedValue({
      startDate: '2026-11-18',
      endDate: '2026-12-17',
      timezone: 'Asia/Kolkata',
      totalAccounts: 12,
      totalAccountBalance: 50000,
      totalTransactionValue: 284770.78,
      totalTransactions: 20,
      successfulTransactions: 18,
      rejectedTransactions: 2,
      failedTransactions: 0,
      pendingTransactions: 0,
      totalIncentives: 150,
      averageTransactionValue: 15820.6,
      highestTransaction: 50000,
      lowestTransaction: 500,
      successRate: 90,
      rejectionRate: 10,
      suspiciousTransactions: 1,
      activeCustomers: 8,
    });
    vi.mocked(analyticsService.getTransactionTrends).mockResolvedValue({
      interval: 'DAILY',
      startDate: '2026-11-18',
      endDate: '2026-12-17',
      timezone: 'Asia/Kolkata',
      data: [],
    });
    vi.mocked(analyticsService.getTransactionStatus).mockResolvedValue({
      startDate: '2026-11-18',
      endDate: '2026-12-17',
      timezone: 'Asia/Kolkata',
      totalAttempts: 20,
      successfulTransactions: 18,
      rejectedTransactions: 2,
      failedTransactions: 0,
      pendingTransactions: 0,
      successPercentage: 90,
      rejectionPercentage: 10,
      failurePercentage: 0,
    });
    vi.mocked(analyticsService.getRejectionReasons).mockResolvedValue([
      { category: 'Insufficient balance', count: 2, percentage: 100 },
    ]);
    vi.mocked(analyticsService.getComparison).mockResolvedValue({
      comparisonType: 'PREVIOUS_PERIOD',
      currentStartDate: '2026-11-18',
      currentEndDate: '2026-12-17',
      previousStartDate: '2026-10-19',
      previousEndDate: '2026-11-17',
      currentValue: 284770.78,
      previousValue: 295669.59,
      valueChangePercentage: -3.69,
      currentCount: 18,
      previousCount: 19,
      countChangePercentage: -5.26,
    });
    vi.mocked(analyticsService.getBusinessOverview).mockResolvedValue({
      startDate: '2026-11-18',
      endDate: '2026-12-17',
      timezone: 'Asia/Kolkata',
      calendarDays: 30,
      totalRegisteredAccounts: 12,
      eligibleCustomers: 12,
      activeCustomers: 8,
      inactiveCustomers: 2,
      insufficientDataCustomers: 2,
      totalAttempts: 20,
      successfulTransactions: 18,
      rejectedTransactions: 2,
      failedTransactions: 0,
      pendingTransactions: 0,
      totalSettledValue: 284770.78,
      totalIncentives: 150,
      averageTransactionValue: 15820.6,
      highestTransactionValue: 50000,
      lowestTransactionValue: 500,
      averageDailyTransactionValue: 9492.36,
      averageDailyTransactionCount: 0.6,
      transactionSuccessRate: 90,
      transactionRejectionRate: 10,
      transactionFailureRate: 0,
      customerActivityRate: 66.67,
      averageTransactionsPerActiveCustomer: 2.25,
      incentiveToTransactionValueRatio: 0.05,
      suspiciousTransactions: 1,
    });
    vi.mocked(analyticsService.getTransactionPatterns).mockResolvedValue({
      startDate: '2026-11-18',
      endDate: '2026-12-17',
      timezone: 'Asia/Kolkata',
      peakHour: 14,
      hourlyDistribution: Array.from({ length: 24 }, (_, hour) => ({
        hour,
        transactionCount: hour === 14 ? 5 : 0,
        totalSettledAmount: hour === 14 ? 50000 : 0,
        averageTransactionAmount: hour === 14 ? 10000 : 0,
      })),
      dayOfWeekDistribution: [
        { dayOfWeek: 'MONDAY', dayNumber: 1, transactionCount: 5, totalAmount: 50000, averageAmount: 10000, successRate: 90 },
      ],
      weekdayVsWeekend: {
        weekdayTransactionCount: 15,
        weekendTransactionCount: 3,
        weekdayTransactionValue: 234770.78,
        weekendTransactionValue: 50000,
        weekdayValuePercentage: 82.44,
        weekendValuePercentage: 17.56,
      },
      amountDistribution: [
        { category: 'SMALL', transactionCount: 5, totalAmount: 2500, percentageOfTransactions: 27.78, percentageOfTotalValue: 0.88 },
      ],
      failureAnalysis: {
        totalRejectedAndFailedAttempts: 2,
        mostFrequentRejectionReason: 'INSUFFICIENT_BALANCE',
        mostFrequentSystemFailureCategory: null,
        categories: [],
      },
    });
    vi.mocked(analyticsService.getBusinessInsights).mockResolvedValue({
      startDate: '2026-11-18',
      endDate: '2026-12-17',
      timezone: 'Asia/Kolkata',
      insights: [
        {
          category: 'TIMING',
          title: 'Peak Transaction Hour',
          description: 'Hour 14:00 (Asia/Kolkata) recorded the highest settled volume.',
          currentValue: 5,
          previousValue: null,
          change: null,
          trend: 'PEAK',
          reportingPeriod: '2026-11-18 to 2026-12-17',
        },
      ],
    });
    vi.mocked(analyticsService.getCustomerInsights).mockResolvedValue({
      startDate: '2026-11-18',
      endDate: '2026-12-17',
      timezone: 'Asia/Kolkata',
      totalCustomers: 12,
      activeCustomers: 8,
      inactiveCustomers: 2,
      insufficientDataCustomers: 2,
      highActivityCustomers: 2,
      moderateActivityCustomers: 3,
      lowActivityCustomers: 3,
      customerActivityPercentage: 66.67,
      averageCustomerBalance: 20000,
      averageOutgoingTransactionAmount: 15000,
      averageIncomingTransactionAmount: 15000,
      totalOutgoingPrincipalValue: 284770.78,
      top5CustomersOutgoingValue: 200000,
      top5ConcentrationPercentage: 70.23,
      top10CustomersOutgoingValue: 284770.78,
      top10ConcentrationPercentage: 100,
    });
    vi.mocked(analyticsService.getCustomerSegments).mockResolvedValue({
      startDate: '2026-11-18',
      endDate: '2026-12-17',
      timezone: 'Asia/Kolkata',
      cashFlow: [],
      segments: [],
    });

    const authValue: AuthContextValue = {
      user: {
        id: 2,
        username: 'analyst_1',
        email: 'analyst@example.com',
        role: 'ANALYST',
        enabled: true,
        financialAccountId: null,
        createdAt: '2026-12-01T00:00:00Z',
        lastLoginAt: null,
      },
      role: 'ANALYST',
      isAuthenticated: true,
      isLoading: false,
      sessionExpired: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      clearSessionExpired: vi.fn(),
    };

    render(
      <QueryClientProvider client={new QueryClient()}>
        <ThemeProvider>
          <AuthContext.Provider value={authValue}>
            <MemoryRouter>
              <FinancialAnalyticsPage />
            </MemoryRouter>
          </AuthContext.Provider>
        </ThemeProvider>
      </QueryClientProvider>
    );

    await waitFor(() =>
      expect(screen.getAllByText('₹2,84,770.78').length).toBeGreaterThan(0)
    );
    expect(screen.getByText('-3.69%')).toBeInTheDocument();
    expect(screen.getAllByText('Insufficient balance').length).toBeGreaterThan(0);
    expect(await screen.findByText('Peak Transaction Hour')).toBeInTheDocument();
    expect(screen.getByText('Peak Transaction Hours (IST)')).toBeInTheDocument();
  });
});
