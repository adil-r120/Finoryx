import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthContext } from '@/context/authContextValue';
import type { AuthContextValue } from '@/context/authContextValue';
import { MyAccountPage } from '@/pages/accounts/MyAccountPage';
import { accountService } from '@/services/accountService';

vi.mock('@/services/accountService', () => ({
  accountService: {
    getMyBalance: vi.fn(),
  },
}));

describe('DashboardLayout & MyAccountPage', () => {
  it('displays INR balance, opens mobile navigation, and interacts with user dropdown', async () => {
    const user = userEvent.setup();
    vi.mocked(accountService.getMyBalance).mockResolvedValue({ amount: 1250.5 });

    const authValue: AuthContextValue = {
      user: {
        id: 7,
        username: 'alex_customer',
        email: 'alex@example.com',
        role: 'CUSTOMER',
        enabled: true,
        financialAccountId: 42,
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
              <MyAccountPage />
            </MemoryRouter>
          </AuthContext.Provider>
        </ThemeProvider>
      </QueryClientProvider>
    );

    await waitFor(() => expect(screen.getByText('₹1,250.50')).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: /open navigation menu/i }));
    expect(screen.getByRole('dialog', { name: /mobile navigation/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /close navigation menu/i }));

    await user.click(screen.getByRole('button', { name: /alex_customer/i }));
    expect(screen.getByRole('menuitem', { name: /sign out/i })).toBeInTheDocument();
  });
});
