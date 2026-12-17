import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthContext, type AuthContextValue } from '@/context/authContextValue';
import { CustomerProfilePage } from '@/pages/customers/CustomerProfilePage';
import { CustomerSegmentsPage } from '@/pages/analytics/CustomerSegmentsPage';
import { analyticsService } from '@/services/analyticsService';

vi.mock('@/services/analyticsService', () => ({
  analyticsService: {
    getCustomerProfile: vi.fn(),
    getCustomerCashFlow: vi.fn(),
    getCustomerSegments: vi.fn(),
    getCustomerInsights: vi.fn(),
  },
}));

describe('Customer 360 & Segmentation', () => {
  it('renders Customer 360 tabs and risk summary', async () => {
    const user = userEvent.setup();
    localStorage.clear();

    vi.mocked(analyticsService.getCustomerProfile).mockResolvedValue({
      customerId: 1,
      customerName: 'cust_360',
      startDate: '2026-11-18',
      endDate: '2026-12-17',
      timezone: 'Asia/Kolkata',
      currentBalance: 4000,
      lastSuccessfulTransactionAt: null,
      mostRecentActivityAt: null,
      totalIncoming: 2000,
      totalOutgoing: 500,
      totalIncentives: 50,
      netFlow: 1550,
      transactionCount: 5,
      sentTransactionCount: 2,
      receivedTransactionCount: 3,
      averageOutgoingAmount: 250,
      largestOutgoingTransaction: 300,
      largestIncomingTransaction: 1000,
      activeDays: 3,
      averageDailyOutgoingAmount: 166.67,
      mostActiveHourUtc: 14,
      daysSinceLastTransaction: 1,
      customerSegment: 'LOW_ACTIVITY',
      completedPredictions: 2,
      suspiciousTransactions: 0,
      highRiskTransactions: 0,
      averageRiskScore: 0.125,
      latestPredictionStatus: 'COMPLETED',
      predictionCoverage: 100,
    });
    vi.mocked(analyticsService.getCustomerCashFlow).mockResolvedValue({
      startDate: '2026-11-18',
      endDate: '2026-12-17',
      timezone: 'Asia/Kolkata',
      cashFlow: [],
    });

    const authValue: AuthContextValue = {
      user: {
        id: 1,
        username: 'cust_360',
        email: 'c360@example.com',
        role: 'CUSTOMER',
        enabled: true,
        financialAccountId: 1,
        createdAt: '2026-12-01T00:00:00Z',
        lastLoginAt: null,
      },
      role: 'CUSTOMER',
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
              <CustomerProfilePage />
            </MemoryRouter>
          </AuthContext.Provider>
        </ThemeProvider>
      </QueryClientProvider>
    );

    await waitFor(() => expect(screen.getByText('₹4,000.00')).toBeInTheDocument());
    expect(screen.getByText('Low Activity')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /risk insights/i }));
    expect(await screen.findByText('12.50 / 100')).toBeInTheDocument();
  });

  it('renders CustomerSegmentsPage with activity tiers', async () => {
    vi.mocked(analyticsService.getCustomerSegments).mockResolvedValue({
      startDate: '2026-11-18',
      endDate: '2026-12-17',
      timezone: 'Asia/Kolkata',
      cashFlow: [],
      segments: [
        {
          segment: 'HIGH_ACTIVITY',
          customerCount: 4,
          customerPercentage: 80,
          aggregateTransactionValue: 100000,
          averageTransactionCount: 35,
        },
        {
          segment: 'LOW_ACTIVITY',
          customerCount: 1,
          customerPercentage: 20,
          aggregateTransactionValue: 500,
          averageTransactionCount: 2,
        },
      ],
    });
    vi.mocked(analyticsService.getCustomerInsights).mockResolvedValue({
      startDate: '2026-11-18',
      endDate: '2026-12-17',
      timezone: 'Asia/Kolkata',
      totalCustomers: 5,
      activeCustomers: 5,
      inactiveCustomers: 0,
      insufficientDataCustomers: 0,
      highActivityCustomers: 4,
      moderateActivityCustomers: 0,
      lowActivityCustomers: 1,
      customerActivityPercentage: 100,
      averageCustomerBalance: 25000,
      averageOutgoingTransactionAmount: 1500,
      averageIncomingTransactionAmount: 1500,
      totalOutgoingPrincipalValue: 105000,
      top5CustomersOutgoingValue: 105000,
      top5ConcentrationPercentage: 100,
      top10CustomersOutgoingValue: 105000,
      top10ConcentrationPercentage: 100,
    });

    const authValue: AuthContextValue = {
      user: {
        id: 2,
        username: 'analyst_seg',
        email: 'seg@example.com',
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
              <CustomerSegmentsPage />
            </MemoryRouter>
          </AuthContext.Provider>
        </ThemeProvider>
      </QueryClientProvider>
    );

    await waitFor(() => expect(screen.getAllByText('High Activity').length).toBeGreaterThan(0));
    expect(screen.getByText('₹1,00,000.00')).toBeInTheDocument();
    expect(await screen.findByText('Customer Transaction Concentration')).toBeInTheDocument();
  });
});
