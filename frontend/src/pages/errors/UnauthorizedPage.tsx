import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { ROLE_HOME_ROUTES } from '@/config/navigation';

export function UnauthorizedPage() {
  const { role } = useAuth();
  const home = role ? ROLE_HOME_ROUTES[role] : '/login';

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg-app)] px-5">
      <div className="w-full max-w-md rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center shadow-[var(--shadow-card)]">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--status-danger-soft)] text-[var(--status-danger)]">
          <ShieldAlert className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Access denied</h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Your current role does not have permission to view this workspace. Your active session
          remains intact.
        </p>
        <div className="mt-6">
          <Link to={home}>
            <Button fullWidth>Go to my workspace</Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
