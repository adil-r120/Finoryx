import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { AuthProvider } from '@/context/AuthContext';
import { useAuth } from '@/hooks/useAuth';
import { authService } from '@/services/authService';
import { getAccessToken } from '@/services/apiClient';

vi.mock('@/services/authService', () => ({
  authService: {
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    getCurrentUser: vi.fn(),
  },
}));

function TestConsumer({ queryClient }: { queryClient: QueryClient }) {
  const { user, isAuthenticated, login, logout } = useAuth();
  return (
    <div>
      <span data-testid="auth-state">{isAuthenticated ? user?.username : 'anonymous'}</span>
      <button
        type="button"
        onClick={async () => {
          queryClient.setQueryData(['private-data'], { secret: 123 });
          await login({ identifier: 'cust_demo', password: 'StrongPass!123' });
        }}
      >
        Do Login
      </button>
      <button type="button" onClick={() => logout()}>
        Do Logout
      </button>
    </div>
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.clearAllMocks();
  });

  it('stores JWT in memory only and clears state and cache on logout', async () => {
    const user = userEvent.setup();
    const queryClient = new QueryClient();

    vi.mocked(authService.login).mockResolvedValue({
      accessToken: 'jwt-in-memory-token',
      tokenType: 'Bearer',
      expiresIn: 1800,
      user: { id: 1, username: 'cust_demo', role: 'CUSTOMER', financialAccountId: 10 },
    });
    vi.mocked(authService.getCurrentUser).mockResolvedValue({
      id: 1,
      username: 'cust_demo',
      email: 'cust@example.com',
      role: 'CUSTOMER',
      enabled: true,
      financialAccountId: 10,
      createdAt: '2026-12-01T00:00:00Z',
      lastLoginAt: null,
    });
    vi.mocked(authService.logout).mockResolvedValue();

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TestConsumer queryClient={queryClient} />
        </AuthProvider>
      </QueryClientProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Do Login' }));
    await waitFor(() => expect(screen.getByTestId('auth-state')).toHaveTextContent('cust_demo'));

    expect(getAccessToken()).toBe('jwt-in-memory-token');
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);

    await user.click(screen.getByRole('button', { name: 'Do Logout' }));
    await waitFor(() => expect(screen.getByTestId('auth-state')).toHaveTextContent('anonymous'));

    expect(getAccessToken()).toBeNull();
    expect(queryClient.getQueryData(['private-data'])).toBeUndefined();
  });
});
