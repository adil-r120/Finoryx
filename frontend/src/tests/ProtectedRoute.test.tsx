import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { AuthContext, type AuthContextValue } from '@/context/authContextValue';

function renderWithAuth(auth: Partial<AuthContextValue>, initialEntry = '/customer') {
  const value: AuthContextValue = {
    user: null,
    role: null,
    isAuthenticated: false,
    isLoading: false,
    sessionExpired: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    clearSessionExpired: vi.fn(),
    ...auth,
  };

  return render(
    <AuthContext.Provider value={value}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/login" element={<div>Login View</div>} />
          <Route path="/session-expired" element={<div>Session Expired View</div>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/customer" element={<div>Secret Customer Data</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('ProtectedRoute', () => {
  it('redirects unauthenticated users to login without flashing protected content', () => {
    renderWithAuth({ isAuthenticated: false });
    expect(screen.getByText('Login View')).toBeInTheDocument();
    expect(screen.queryByText('Secret Customer Data')).not.toBeInTheDocument();
  });

  it('redirects expired sessions to session-expired page', () => {
    renderWithAuth({ isAuthenticated: false, sessionExpired: true });
    expect(screen.getByText('Session Expired View')).toBeInTheDocument();
  });
});
