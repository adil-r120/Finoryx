import { Eye } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatDateTime } from '@/utils/formatDate';
import {
  formatSecurityEventLabel,
  getSecurityEventBadgeVariant,
} from '@/utils/formatSecurityEvent';
import type { SecurityAuditDto } from '@/types/security';

interface SecurityEventTableProps {
  events: SecurityAuditDto[];
  isLoading: boolean;
  page: number;
  totalPages: number;
  totalElements: number;
  onPageChange: (nextPage: number) => void;
  onInspect: (event: SecurityAuditDto) => void;
}

export function SecurityEventTable({
  events,
  isLoading,
  page,
  totalPages,
  totalElements,
  onPageChange,
  onInspect,
}: SecurityEventTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-2.5 p-4">
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="px-4 py-10 text-center text-sm text-[var(--text-secondary)]">
        No security audit events recorded for the selected filters.
      </div>
    );
  }

  return (
    <div>
      {/* Desktop Table */}
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-xs uppercase tracking-wider text-[var(--text-secondary)]">
              <th className="px-4 py-3 font-semibold">Timestamp</th>
              <th className="px-4 py-3 font-semibold">User</th>
              <th className="px-4 py-3 font-semibold">Event Type</th>
              <th className="px-4 py-3 font-semibold">Outcome</th>
              <th className="px-4 py-3 font-semibold">Reason Category</th>
              <th className="px-4 py-3 text-right font-semibold">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {events.map((ev) => (
              <tr key={ev.id} className="hover:bg-[var(--bg-elevated)]/60">
                <td className="tabular-nums px-4 py-3 text-xs text-[var(--text-secondary)]">
                  {formatDateTime(ev.timestamp)}
                </td>
                <td className="px-4 py-3 font-medium text-[var(--text-primary)]">
                  {ev.username || (ev.userId ? `USR-${String(ev.userId).padStart(4, '0')}` : '—')}
                </td>
                <td className="px-4 py-3">
                  <Badge variant={getSecurityEventBadgeVariant(ev.eventType, ev.outcome)}>
                    {formatSecurityEventLabel(ev.eventType)}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge variant={ev.outcome === 'SUCCESS' ? 'success' : 'danger'}>
                    {ev.outcome}
                  </Badge>
                </td>
                <td className="px-4 py-3 font-mono text-xs text-[var(--text-secondary)]">
                  {ev.reasonCode || 'STANDARD'}
                </td>
                <td className="px-4 py-3 text-right">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onInspect(ev)}
                    leftIcon={<Eye className="h-3.5 w-3.5" />}
                  >
                    Details
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="divide-y divide-[var(--border-subtle)] lg:hidden">
        {events.map((ev) => (
          <div key={ev.id} className="space-y-2.5 p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {formatSecurityEventLabel(ev.eventType)}
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {ev.username || (ev.userId ? `USR-${String(ev.userId).padStart(4, '0')}` : 'Anonymous')}
                </p>
              </div>
              <Badge variant={ev.outcome === 'SUCCESS' ? 'success' : 'danger'}>
                {ev.outcome}
              </Badge>
            </div>
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>{formatDateTime(ev.timestamp)}</span>
              <Button type="button" variant="outline" size="sm" onClick={() => onInspect(ev)}>
                Details
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] px-4 py-3 text-xs text-[var(--text-secondary)]">
        <span>
          Page {page + 1} of {Math.max(1, totalPages)} ({totalElements} events)
        </span>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page <= 0}
            onClick={() => onPageChange(page - 1)}
          >
            Previous
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page + 1 >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
