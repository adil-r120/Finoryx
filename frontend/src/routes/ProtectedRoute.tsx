import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Spinner } from '@/components/ui/Spinner';

export function ProtectedRoute() {
  const { isAuthenticated, isLoading, sessionExpired } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-app)]">
        <Spinner size="lg" label="Verifying authentication" />
      </div>
    );
  }

  if (!isAuthenticated) {
    if (sessionExpired) {
      return <Navigate to="/session-expired" replace />;
    }
    const safeFrom = location.pathname.startsWith('/') ? location.pathname : '/dashboard';
    return <Navigate to="/login" replace state={{ from: safeFrom }} />;
  }

  return <Outlet />;
}
