import { useEffect } from 'react';
import { X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { formatDateTime } from '@/utils/formatDate';
import {
  formatSecurityEventLabel,
  getSecurityEventBadgeVariant,
} from '@/utils/formatSecurityEvent';
import type { SecurityAuditDto } from '@/types/security';

interface SecurityEventDrawerProps {
  event: SecurityAuditDto | null;
  onClose: () => void;
}

export function SecurityEventDrawer({ event, onClose }: SecurityEventDrawerProps) {
  useEffect(() => {
    if (!event) return;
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
  }, [event, onClose]);

  if (!event) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Security event details"
        className="relative z-10 flex h-full w-full flex-col overflow-y-auto border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl sm:max-w-md"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              SEC-{String(event.id).padStart(5, '0')}
            </p>
            <h2 className="mt-0.5 text-lg font-bold text-[var(--text-primary)]">
              {formatSecurityEventLabel(event.eventType)}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close security event details"
            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={getSecurityEventBadgeVariant(event.eventType, event.outcome)}>
              {formatSecurityEventLabel(event.eventType)}
            </Badge>
            <Badge variant={event.outcome === 'SUCCESS' ? 'success' : 'danger'}>
              {event.outcome}
            </Badge>
          </div>

          <dl className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] text-sm">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <dt className="text-[var(--text-secondary)]">Event Reference</dt>
              <dd className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                SEC-{String(event.id).padStart(5, '0')}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <dt className="text-[var(--text-secondary)]">Timestamp</dt>
              <dd className="tabular-nums text-xs font-medium text-[var(--text-primary)]">
                {formatDateTime(event.timestamp)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <dt className="text-[var(--text-secondary)]">User Reference</dt>
              <dd className="font-medium text-[var(--text-primary)]">
                {event.username || (event.userId ? `USR-${String(event.userId).padStart(4, '0')}` : 'Anonymous')}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <dt className="text-[var(--text-secondary)]">Event Code</dt>
              <dd className="font-mono text-xs text-[var(--text-secondary)]">{event.eventType}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <dt className="text-[var(--text-secondary)]">Reason Category</dt>
              <dd className="font-mono text-xs font-medium text-[var(--text-primary)]">
                {event.reasonCode || 'STANDARD'}
              </dd>
            </div>
          </dl>

          <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
            Security audit entries are immutable and never store passwords, tokens, or authentication
            secrets.
          </p>
        </div>
      </aside>
    </div>
  );
}
