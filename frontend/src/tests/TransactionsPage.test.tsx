import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthContext, type AuthContextValue } from '@/context/authContextValue';
import { TransactionsPage } from '@/pages/transactions/TransactionsPage';
import { transactionService } from '@/services/transactionService';

vi.mock('@/services/transactionService', () => ({
  transactionService: {
    getMyTransactions: vi.fn(),
    getAdminTransactionHistory: vi.fn(),
    submitTransfer: vi.fn(),
  },
}));

describe('TransactionsPage', () => {
  it('renders transactions, filters by search/status, and opens details drawer', async () => {
    const user = userEvent.setup();
    vi.mocked(transactionService.getMyTransactions).mockResolvedValue([
      {
        id: 1,
        transactionId: 'tx-abc-111',
        sender: { id: 10 },
        recipient: { id: 20 },
        amount: 500,
        incentive: 10,
        status: 'SUCCESS',
        createdAt: '2026-12-15T10:00:00Z',
        completedAt: '2026-12-15T10:00:01Z',
        failureReason: null,
      },
      {
        id: 2,
        transactionId: 'tx-def-222',
        sender: { id: 30 },
        recipient: { id: 10 },
        amount: 1200,
        incentive: 0,
        status: 'REJECTED',
        createdAt: '2026-12-16T10:00:00Z',
        completedAt: null,
        failureReason: 'Insufficient balance',
      },
    ]);

    const authValue: AuthContextValue = {
      user: {
        id: 1,
        username: 'cust_tx',
        email: 'tx@example.com',
        role: 'CUSTOMER',
        enabled: true,
        financialAccountId: 10,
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
              <TransactionsPage />
            </MemoryRouter>
          </AuthContext.Provider>
        </ThemeProvider>
      </QueryClientProvider>
    );

    await waitFor(() => expect(screen.getAllByText('-₹500.00').length).toBeGreaterThan(0));
    expect(screen.getAllByText('+₹1,200.00').length).toBeGreaterThan(0);

    await user.type(screen.getByLabelText(/^search$/i), 'tx-def-222');
    expect(screen.queryByText('-₹500.00')).not.toBeInTheDocument();
    expect(screen.getAllByText('+₹1,200.00').length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: /details/i }));
    expect(await screen.findByRole('dialog', { name: /transaction details/i })).toBeInTheDocument();
    expect(screen.getByText('Insufficient balance')).toBeInTheDocument();

    // Privacy mode disables report export and warns user
    await user.click(screen.getByRole('button', { name: /close/i }));
    await user.click(screen.getByRole('button', { name: /hide/i }));
    expect(await screen.findByText('Privacy Mode Active')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /download report/i })).toBeDisabled();
  });
});
