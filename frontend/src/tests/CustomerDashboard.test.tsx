import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthContext, type AuthContextValue } from '@/context/authContextValue';
import { CustomerDashboard } from '@/pages/dashboard/CustomerDashboard';
import { accountService } from '@/services/accountService';
import { analyticsService } from '@/services/analyticsService';
import { transactionService } from '@/services/transactionService';

vi.mock('@/services/accountService', () => ({
  accountService: { getMyBalance: vi.fn() },
}));
vi.mock('@/services/analyticsService', () => ({
  analyticsService: {
    getCustomerProfile: vi.fn(),
    getCustomerCashFlow: vi.fn(),
  },
}));
vi.mock('@/services/transactionService', () => ({
  transactionService: { getMyTransactions: vi.fn() },
}));

describe('CustomerDashboard', () => {
  it('displays INR KPIs, empty state, and toggles privacy mode', async () => {
    const user = userEvent.setup();
    localStorage.clear();
    vi.mocked(accountService.getMyBalance).mockResolvedValue({ amount: 2500 });
    vi.mocked(analyticsService.getCustomerProfile).mockResolvedValue({
      customerId: 1,
      customerName: 'cust_one',
      startDate: '2026-11-18',
      endDate: '2026-12-17',
      timezone: 'Asia/Kolkata',
      currentBalance: 2500,
      lastSuccessfulTransactionAt: null,
      mostRecentActivityAt: null,
      totalIncoming: 1000,
      totalOutgoing: 500,
      totalIncentives: 25,
      netFlow: 525,
      transactionCount: 0,
      sentTransactionCount: 0,
      receivedTransactionCount: 0,
      averageOutgoingAmount: 0,
      largestOutgoingTransaction: 0,
      largestIncomingTransaction: 0,
      activeDays: 0,
      averageDailyOutgoingAmount: 0,
      mostActiveHourUtc: null,
      daysSinceLastTransaction: null,
      customerSegment: 'LOW_ACTIVITY',
      completedPredictions: 0,
      suspiciousTransactions: 0,
      highRiskTransactions: 0,
      averageRiskScore: null,
      latestPredictionStatus: null,
      predictionCoverage: null,
    });
    vi.mocked(analyticsService.getCustomerCashFlow).mockResolvedValue({
      startDate: '2026-11-18',
      endDate: '2026-12-17',
      timezone: 'Asia/Kolkata',
      cashFlow: [],
    });
    vi.mocked(transactionService.getMyTransactions).mockResolvedValue([]);

    const authValue: AuthContextValue = {
      user: {
        id: 1,
        username: 'cust_one',
        email: 'c1@example.com',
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
              <CustomerDashboard />
            </MemoryRouter>
          </AuthContext.Provider>
        </ThemeProvider>
      </QueryClientProvider>
    );

    await waitFor(() => expect(screen.getByText('₹2,500.00')).toBeInTheDocument());
    expect(screen.getAllByText('₹1,000.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('₹500.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('₹25.00').length).toBeGreaterThan(0);
    expect(screen.getByText('No transactions yet')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /hide monetary values/i }));
    expect(screen.queryByText('₹2,500.00')).not.toBeInTheDocument();
  });
});
