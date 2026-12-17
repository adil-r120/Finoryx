import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { RoleRoute } from '@/routes/RoleRoute';
import { AuthContext, type AuthContextValue } from '@/context/authContextValue';

describe('RoleRoute', () => {
  it('renders access denied for unauthorized roles without flashing protected route', () => {
    const authValue: AuthContextValue = {
      user: {
        id: 1,
        username: 'cust_one',
        email: 'c1@example.com',
        role: 'CUSTOMER',
        enabled: true,
        financialAccountId: 5,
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
      <AuthContext.Provider value={authValue}>
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
              <Route path="/admin" element={<div>Admin Controls</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    );

    expect(screen.getByText(/access denied/i)).toBeInTheDocument();
    expect(screen.queryByText('Admin Controls')).not.toBeInTheDocument();
  });
});
