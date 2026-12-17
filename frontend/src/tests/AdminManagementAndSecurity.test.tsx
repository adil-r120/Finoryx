import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthContext, type AuthContextValue } from '@/context/authContextValue';
import { UserManagementPage } from '@/pages/admin/UserManagementPage';
import { SecurityLogsPage } from '@/pages/admin/SecurityLogsPage';
import { adminService } from '@/services/adminService';
import { securityService } from '@/services/securityService';
import type { UserProfile } from '@/types/auth';

vi.mock('@/services/adminService', () => ({
  adminService: {
    listUsers: vi.fn(),
    getUsersSummary: vi.fn(),
    getUser: vi.fn(),
    updateAccountStatus: vi.fn(),
  },
}));

vi.mock('@/services/securityService', () => ({
  securityService: {
    listSecurityAudits: vi.fn(),
    getSecurityAuditsSummary: vi.fn(),
    getProfile: vi.fn(),
    changePassword: vi.fn(),
  },
}));

const ADMIN_USER: UserProfile = {
  id: 1,
  username: 'demo_admin',
  email: 'admin@example.com',
  role: 'ADMIN',
  enabled: true,
  financialAccountId: null,
  createdAt: '2026-12-01T00:00:00Z',
  lastLoginAt: '2026-12-17T08:00:00Z',
};

function renderAdminView(ui: React.ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const authValue: AuthContextValue = {
    user: ADMIN_USER,
    role: 'ADMIN',
    isAuthenticated: true,
    isLoading: false,
    sessionExpired: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    clearSessionExpired: vi.fn(),
  };

  return render(
    <QueryClientProvider client={qc}>
      <ThemeProvider>
        <AuthContext.Provider value={authValue}>
          <MemoryRouter>{ui}</MemoryRouter>
        </AuthContext.Provider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe('Admin User Management & Security Audit Dashboard', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders UserManagementPage, inspects drawer, confirms deactivation, and handles cancellation', async () => {
    const user = userEvent.setup();
    vi.mocked(adminService.getUsersSummary).mockResolvedValue({
      totalUsers: 5,
      activeUsers: 4,
      disabledUsers: 1,
      customerCount: 3,
      adminCount: 1,
      analystCount: 1,
    });
    vi.mocked(adminService.listUsers).mockResolvedValue({
      content: [
        {
          id: 2,
          username: 'demo_customer_01',
          email: 'cust1@example.com',
          role: 'CUSTOMER',
          enabled: true,
          financialAccountId: 1,
          createdAt: '2026-12-01T00:00:00Z',
          lastLoginAt: '2026-12-17T09:00:00Z',
        },
      ],
      totalElements: 1,
      totalPages: 1,
      number: 0,
      size: 20,
    });
    vi.mocked(adminService.updateAccountStatus).mockResolvedValue({
      id: 2,
      username: 'demo_customer_01',
      email: 'cust1@example.com',
      role: 'CUSTOMER',
      enabled: false,
      financialAccountId: 1,
      createdAt: '2026-12-01T00:00:00Z',
      lastLoginAt: '2026-12-17T09:00:00Z',
    });

    renderAdminView(<UserManagementPage />);

    await waitFor(() => {
      expect(screen.getByText('Total Registered Users')).toBeInTheDocument();
      expect(screen.getAllByText('demo_customer_01').length).toBeGreaterThan(0);
    });

    // Open details drawer and close via Escape
    await user.click(screen.getAllByRole('button', { name: /details/i })[0]);
    expect(screen.getByRole('dialog', { name: /user details for demo_customer_01/i })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: /user details for demo_customer_01/i })
      ).not.toBeInTheDocument();
    });

    // Cancel deactivation
    await user.click(screen.getAllByRole('button', { name: /^deactivate$/i })[0]);
    expect(screen.getByText('Deactivate account?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(adminService.updateAccountStatus).not.toHaveBeenCalled();

    // Confirm deactivation
    await user.click(screen.getAllByRole('button', { name: /^deactivate$/i })[0]);
    await user.click(screen.getByRole('button', { name: 'Deactivate account' }));

    await waitFor(() => {
      expect(adminService.updateAccountStatus).toHaveBeenCalledWith(2, false);
      expect(screen.getByText('demo_customer_01 has been deactivated.')).toBeInTheDocument();
    });
  });

  it('renders SecurityLogsPage, translates event labels, opens SecurityEventDrawer, and handles empty state', async () => {
    const user = userEvent.setup();
    vi.mocked(securityService.getSecurityAuditsSummary).mockResolvedValue({
      totalEvents: 2,
      loginSuccessCount: 1,
      loginFailedCount: 1,
      accessDeniedCount: 0,
      accountStatusChangeCount: 0,
      passwordChangedCount: 0,
      logoutCount: 0,
      dailyActivity: [{ date: '2026-12-17', successCount: 1, failedCount: 1 }],
    });
    vi.mocked(securityService.listSecurityAudits)
      .mockResolvedValueOnce({
        content: [
          {
            id: 11,
            userId: 2,
            username: 'demo_customer_01',
            eventType: 'LOGIN_FAILED',
            timestamp: '2026-12-17T09:15:00Z',
            outcome: 'FAILURE',
            reasonCode: 'BAD_CREDENTIALS',
          },
        ],
        totalElements: 1,
        totalPages: 1,
        number: 0,
        size: 20,
      })
      .mockResolvedValueOnce({
        content: [],
        totalElements: 0,
        totalPages: 1,
        number: 0,
        size: 20,
      });

    renderAdminView(<SecurityLogsPage />);

    await waitFor(() => {
      expect(screen.getByText('BAD_CREDENTIALS')).toBeInTheDocument();
    });

    await user.click(screen.getAllByRole('button', { name: /details/i })[0]);
    expect(screen.getByRole('dialog', { name: 'Security event details' })).toBeInTheDocument();
    expect(screen.getAllByText('SEC-00011').length).toBeGreaterThan(0);
    await user.keyboard('{Escape}');

    // Filter to trigger empty audit state
    await user.selectOptions(screen.getByLabelText('Event Type'), 'ACCESS_DENIED');
    await waitFor(() => {
      expect(
        screen.getByText('No security audit events recorded for the selected filters.')
      ).toBeInTheDocument();
    });
  });
});
