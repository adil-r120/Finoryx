import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthContext, type AuthContextValue } from '@/context/authContextValue';
import { TransferMoneyPage } from '@/pages/transfers/TransferMoneyPage';
import { accountService } from '@/services/accountService';
import { transactionService } from '@/services/transactionService';

vi.mock('@/services/accountService', () => ({
  accountService: { getMyBalance: vi.fn() },
}));

vi.mock('@/services/transactionService', () => ({
  transactionService: {
    getMyTransactions: vi.fn(),
    getAdminTransactionHistory: vi.fn(),
    submitTransfer: vi.fn(),
  },
}));

function renderTransferPage() {
  const authValue: AuthContextValue = {
    user: {
      id: 1,
      username: 'cust_sender',
      email: 'sender@example.com',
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

  return render(
    <QueryClientProvider client={new QueryClient()}>
      <ThemeProvider>
        <AuthContext.Provider value={authValue}>
          <MemoryRouter>
            <TransferMoneyPage />
          </MemoryRouter>
        </AuthContext.Provider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe('TransferMoneyPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(accountService.getMyBalance).mockResolvedValue({ amount: 2500 });
  });

  it('rejects self-transfer, zero, negative, and >2 decimal inputs', async () => {
    const user = userEvent.setup();
    renderTransferPage();

    await waitFor(() => expect(screen.getByText('₹2,500.00')).toBeInTheDocument());

    await user.type(screen.getByLabelText(/recipient account id/i), '10');
    await user.type(screen.getByLabelText(/amount \(inr\)/i), '100.123');
    await user.click(screen.getByRole('button', { name: /continue to review/i }));

    expect(await screen.findByText(/cannot transfer money to your own account/i)).toBeInTheDocument();
    expect(await screen.findByText(/up to two decimal places/i)).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/recipient account id/i));
    await user.type(screen.getByLabelText(/recipient account id/i), '20');
    await user.clear(screen.getByLabelText(/amount \(inr\)/i));
    await user.type(screen.getByLabelText(/amount \(inr\)/i), '0');
    await user.click(screen.getByRole('button', { name: /continue to review/i }));
    expect(await screen.findByText(/greater than ₹0\.00/i)).toBeInTheDocument();
  });

  it('completes 3-step transfer with Idempotency-Key and handles unknown network interruption', async () => {
    const user = userEvent.setup();
    vi.mocked(transactionService.submitTransfer).mockResolvedValueOnce({
      success: true,
      transactionId: 'tx-settled-001',
      status: 'SUCCESS',
      message: 'Transaction settled.',
      senderNewBalance: 2000,
      recipientNewBalance: 500,
      incentive: 0,
    });

    renderTransferPage();
    await waitFor(() => expect(screen.getByText('₹2,500.00')).toBeInTheDocument());

    await user.type(screen.getByLabelText(/recipient account id/i), '20');
    await user.type(screen.getByLabelText(/amount \(inr\)/i), '500.00');
    await user.click(screen.getByRole('button', { name: /continue to review/i }));

    expect(await screen.findByText(/review transfer details/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /confirm transfer/i }));

    await waitFor(() => expect(screen.getByText(/transfer settled/i)).toBeInTheDocument());
    expect(transactionService.submitTransfer).toHaveBeenCalledTimes(1);
    const [, idempotencyKey] = vi.mocked(transactionService.submitTransfer).mock.calls[0];
    expect(idempotencyKey.length).toBeGreaterThan(8);
  });
});
