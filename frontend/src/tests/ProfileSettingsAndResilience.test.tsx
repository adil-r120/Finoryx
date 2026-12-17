import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthContext, type AuthContextValue } from '@/context/authContextValue';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { ProfilePage } from '@/pages/profile/ProfilePage';
import { SettingsPage } from '@/pages/settings/SettingsPage';
import { securityService } from '@/services/securityService';
import type { UserProfile } from '@/types/auth';

vi.mock('@/services/securityService', () => ({
  securityService: {
    listSecurityAudits: vi.fn(),
    getSecurityAuditsSummary: vi.fn(),
    getProfile: vi.fn(),
    changePassword: vi.fn(),
  },
}));

const CUSTOMER_USER: UserProfile = {
  id: 2,
  username: 'demo_customer_01',
  email: 'cust1@example.com',
  role: 'CUSTOMER',
  enabled: true,
  financialAccountId: 1,
  createdAt: '2026-12-01T00:00:00Z',
  lastLoginAt: '2026-12-17T08:00:00Z',
};

function renderPage(ui: React.ReactNode, logoutMock = vi.fn().mockResolvedValue(undefined)) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const authValue: AuthContextValue = {
    user: CUSTOMER_USER,
    role: 'CUSTOMER',
    isAuthenticated: true,
    isLoading: false,
    sessionExpired: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: logoutMock,
    clearSessionExpired: vi.fn(),
  };

  return render(
    <QueryClientProvider client={qc}>
      <ThemeProvider>
        <AuthContext.Provider value={authValue}>
          <MemoryRouter initialEntries={['/settings']}>
            <Routes>
              <Route path="/settings" element={ui} />
              <Route path="/profile" element={ui} />
              <Route path="/login" element={<div>Login Page</div>} />
            </Routes>
          </MemoryRouter>
        </AuthContext.Provider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe('Profile, Settings, Password Change & ErrorBoundary', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(securityService.getProfile).mockResolvedValue(CUSTOMER_USER);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders ProfilePage with verified account information only', async () => {
    renderPage(<ProfilePage />);

    await waitFor(() => {
      expect(screen.getAllByText('demo_customer_01').length).toBeGreaterThan(0);
      expect(screen.getAllByText('cust1@example.com').length).toBeGreaterThan(0);
    });
    expect(screen.queryByText(/credit score/i)).not.toBeInTheDocument();
  });

  it('updates theme, system preference, privacy mode, and compact sidebar in SettingsPage', async () => {
    const user = userEvent.setup();
    renderPage(<SettingsPage />);

    await user.click(screen.getByRole('button', { name: 'Dark' }));
    expect(localStorage.getItem('midascore-theme')).toBe('dark');

    await user.click(screen.getByRole('button', { name: 'System' }));
    expect(localStorage.getItem('midascore-theme')).toBe('system');

    await user.click(screen.getByRole('switch', { name: 'Toggle privacy mode' }));
    expect(localStorage.getItem('midascore-privacy')).toBe('true');

    await user.click(screen.getByRole('switch', { name: 'Toggle compact sidebar' }));
    expect(localStorage.getItem('midascore-sidebar-compact')).toBe('true');
  });

  it('validates password mismatch and redirects to /login after successful password change', async () => {
    const user = userEvent.setup();
    const logoutMock = vi.fn().mockResolvedValue(undefined);
    vi.mocked(securityService.changePassword).mockResolvedValue({
      message: 'Password updated successfully.',
    });

    renderPage(<SettingsPage />, logoutMock);

    await user.type(screen.getByLabelText('Current password'), 'OldPass123!');
    await user.type(screen.getByLabelText('New password'), 'NewPass123!');
    await user.type(screen.getByLabelText('Confirm new password'), 'Different123!');
    await user.click(screen.getByRole('button', { name: /update password/i }));

    expect(screen.getByText('Passwords do not match.')).toBeInTheDocument();
    expect(securityService.changePassword).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText('Confirm new password'));
    await user.type(screen.getByLabelText('Confirm new password'), 'NewPass123!');
    await user.click(screen.getByRole('button', { name: /update password/i }));

    await waitFor(() => {
      expect(securityService.changePassword).toHaveBeenCalledWith({
        currentPassword: 'OldPass123!',
        newPassword: 'NewPass123!',
        confirmPassword: 'NewPass123!',
      });
      expect(logoutMock).toHaveBeenCalled();
      expect(screen.getByText('Login Page')).toBeInTheDocument();
    });
  });

  it('renders ErrorBoundary recovery UI when a child throws', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    function Boom(): React.ReactNode {
      throw new Error('Render crash');
    }

    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>
    );

    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    spy.mockRestore();
  });
});
