import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { maskAccountReference } from '@/utils/formatCurrency';
import { formatDateTime } from '@/utils/formatDate';
import type { AdminUserDto } from '@/types/admin';

function maskEmailAddress(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '•••';
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}•••@${domain}`;
}

interface UserDetailsDrawerProps {
  user: AdminUserDto | null;
  currentAdminId?: number;
  onClose: () => void;
  onRequestStatusChange: (user: AdminUserDto, targetEnabled: boolean) => void;
}

export function UserDetailsDrawer({
  user,
  currentAdminId,
  onClose,
  onRequestStatusChange,
}: UserDetailsDrawerProps) {
  useEffect(() => {
    if (!user) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      prevFocus?.focus?.();
    };
  }, [user, onClose]);

  if (!user) {
    return null;
  }

  const isSelf = currentAdminId === user.id;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`User details for ${user.username}`}
        className="relative z-10 flex h-full w-full flex-col overflow-y-auto border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl sm:max-w-md"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              USR-{String(user.id).padStart(4, '0')}
            </p>
            <h2 className="mt-0.5 text-lg font-bold text-[var(--text-primary)]">{user.username}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close user details"
            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="info">{user.role}</Badge>
            <Badge variant={user.enabled ? 'success' : 'danger'}>
              {user.enabled ? 'Active' : 'Disabled'}
            </Badge>
          </div>

          <dl className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] text-sm">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <dt className="text-[var(--text-secondary)]">Masked Email</dt>
              <dd className="font-medium text-[var(--text-primary)]">
                {maskEmailAddress(user.email)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <dt className="text-[var(--text-secondary)]">Linked Account</dt>
              <dd className="tabular-nums font-medium text-[var(--text-primary)]">
                {user.financialAccountId
                  ? maskAccountReference(user.financialAccountId)
                  : 'Not linked'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <dt className="text-[var(--text-secondary)]">Registered At</dt>
              <dd className="tabular-nums text-xs font-medium text-[var(--text-primary)]">
                {formatDateTime(user.createdAt)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <dt className="text-[var(--text-secondary)]">Last Login</dt>
              <dd className="tabular-nums text-xs font-medium text-[var(--text-primary)]">
                {user.lastLoginAt ? formatDateTime(user.lastLoginAt) : 'No sign-in recorded'}
              </dd>
            </div>
          </dl>

          {user.financialAccountId && (
            <Link
              to={`/customers/${user.financialAccountId}`}
              onClick={onClose}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[#059669]/50"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              View Customer 360 Profile
            </Link>
          )}
        </div>

        <div className="mt-auto border-t border-[var(--border-subtle)] pt-4">
          {isSelf ? (
            <p className="text-xs text-[var(--text-secondary)]">
              You cannot deactivate your own administrator account.
            </p>
          ) : (
            <Button
              type="button"
              variant={user.enabled ? 'danger' : 'primary'}
              fullWidth
              onClick={() => onRequestStatusChange(user, !user.enabled)}
            >
              {user.enabled ? 'Deactivate account' : 'Activate account'}
            </Button>
          )}
        </div>
      </aside>
    </div>
  );
}
