import { useEffect } from 'react';
import { ShieldAlert, UserCheck, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { AdminUserDto } from '@/types/admin';

interface UserStatusDialogProps {
  user: AdminUserDto | null;
  targetEnabled: boolean;
  isSubmitting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function UserStatusDialog({
  user,
  targetEnabled,
  isSubmitting,
  onConfirm,
  onCancel,
}: UserStatusDialogProps) {
  useEffect(() => {
    if (!user) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [user, isSubmitting, onCancel]);

  if (!user) {
    return null;
  }

  const isDeactivating = !targetEnabled;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-status-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${
                isDeactivating
                  ? 'bg-[var(--status-danger-soft)] text-[var(--status-danger)]'
                  : 'bg-[var(--status-positive-soft)] text-[var(--status-positive)]'
              }`}
            >
              {isDeactivating ? (
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              ) : (
                <UserCheck className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <h3
              id="user-status-dialog-title"
              className="text-lg font-bold text-[var(--text-primary)]"
            >
              {isDeactivating ? 'Deactivate account?' : 'Activate account?'}
            </h3>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
          {isDeactivating
            ? 'This user will lose access to their account and will need administrator approval to sign in again.'
            : 'This user will regain access to sign in with their authorized role.'}
        </p>

        <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs">
          <span className="font-semibold text-[var(--text-primary)]">{user.username}</span>
          <span className="mx-2 text-[var(--text-secondary)]">•</span>
          <span className="text-[var(--text-secondary)]">{user.role}</span>
        </div>

        <div className="mt-5 flex justify-end gap-2.5">
          <Button type="button" variant="ghost" disabled={isSubmitting} onClick={onCancel}>
            Cancel
          </Button>
          <Button
            type="button"
            variant={isDeactivating ? 'danger' : 'primary'}
            isLoading={isSubmitting}
            onClick={onConfirm}
          >
            {isDeactivating ? 'Deactivate account' : 'Activate account'}
          </Button>
        </div>
      </div>
    </div>
  );
}
