import { ServerCrash } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface ServerErrorPageProps {
  onRetry?: () => void;
}

export function ServerErrorPage({ onRetry }: ServerErrorPageProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg-app)] px-5">
      <div className="w-full max-w-md rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center shadow-[var(--shadow-card)]">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--status-danger-soft)] text-[var(--status-danger)]">
          <ServerCrash className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Service unavailable</h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          MidasCore encountered an unexpected error. Please retry in a moment.
        </p>
        {onRetry && (
          <div className="mt-6">
            <Button fullWidth onClick={onRetry}>
              Retry
            </Button>
          </div>
        )}
      </div>
    </main>
  );
}
