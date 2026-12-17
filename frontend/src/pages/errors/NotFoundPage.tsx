import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { ROLE_HOME_ROUTES } from '@/config/navigation';

export function NotFoundPage() {
  const { isAuthenticated, role } = useAuth();
  const target = isAuthenticated && role ? ROLE_HOME_ROUTES[role] : '/login';

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg-app)] px-5">
      <div className="w-full max-w-md rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center shadow-[var(--shadow-card)]">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-emerald)]">
          404
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">Page not found</h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          The page you requested does not exist or is not enabled in this phase.
        </p>
        <div className="mt-6">
          <Link to={target}>
            <Button fullWidth>Return to workspace</Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
