import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';

export function SessionExpiredPage() {
  const { clearSessionExpired } = useAuth();

  return (
    <AuthLayout>
      <div className="w-full max-w-[400px] text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--status-warning-soft)] text-[var(--status-warning)]">
          <Clock className="h-7 w-7" aria-hidden="true" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          Session expired
        </h2>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          For your security, MidasCore sessions expire automatically and tokens are held only in
          memory. Sign in again to continue.
        </p>
        <div className="mt-6">
          <Link to="/login" onClick={clearSessionExpired}>
            <Button fullWidth size="lg">
              Return to sign in
            </Button>
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
