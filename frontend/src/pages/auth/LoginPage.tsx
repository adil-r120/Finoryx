import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import { AuthLayout } from '@/layouts/AuthLayout';
import { LoginForm } from '@/components/auth/LoginForm';
import { useAuth } from '@/hooks/useAuth';
import { ROLE_HOME_ROUTES } from '@/config/navigation';
import type { LoginFormValues } from '@/validation/authSchema';

interface LocationState {
  from?: string;
  registered?: boolean;
  passwordChanged?: boolean;
  message?: string;
}

export function LoginPage() {
  const { isAuthenticated, role, login, sessionExpired, clearSessionExpired } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as LocationState | null) ?? null;

  if (isAuthenticated && role) {
    return <Navigate to={ROLE_HOME_ROUTES[role]} replace />;
  }

  const handleLogin = async (values: LoginFormValues) => {
    clearSessionExpired();
    const profile = await login(values);
    const defaultTarget = ROLE_HOME_ROUTES[profile.role];
    const requestedFrom = state?.from;
    const isSafeInternal =
      typeof requestedFrom === 'string' &&
      requestedFrom.startsWith('/') &&
      !requestedFrom.startsWith('/login') &&
      !requestedFrom.startsWith('/register');

    navigate(isSafeInternal ? requestedFrom : defaultTarget, { replace: true });
  };

  return (
    <AuthLayout>
      <LoginForm
        onSubmitCredentials={handleLogin}
        sessionExpiredMessage={
          sessionExpired ? 'Your session has expired. Please sign in again.' : null
        }
        registrationSuccessMessage={
          state?.passwordChanged
            ? state.message || 'Password updated successfully. Please sign in with your new password.'
            : state?.registered
              ? 'Your customer account has been created. Sign in with your credentials.'
              : null
        }
      />
    </AuthLayout>
  );
}
