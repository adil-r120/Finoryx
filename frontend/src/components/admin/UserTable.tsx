import { Eye } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { maskAccountReference } from '@/utils/formatCurrency';
import { formatDateTime } from '@/utils/formatDate';
import type { AdminUserDto } from '@/types/admin';

interface UserTableProps {
  users: AdminUserDto[];
  currentAdminId?: number;
  isLoading: boolean;
  page: number;
  totalPages: number;
  totalElements: number;
  onPageChange: (nextPage: number) => void;
  onInspect: (user: AdminUserDto) => void;
  onRequestStatusChange: (user: AdminUserDto, targetEnabled: boolean) => void;
}

export function UserTable({
  users,
  currentAdminId,
  isLoading,
  page,
  totalPages,
  totalElements,
  onPageChange,
  onInspect,
  onRequestStatusChange,
}: UserTableProps) {
  if (isLoading) {
    return (
      <div className="space-y-2.5 p-4">
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="px-4 py-10 text-center text-sm text-[var(--text-secondary)]">
        No users match the selected filters.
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
              <th className="px-4 py-3 font-semibold">Reference</th>
              <th className="px-4 py-3 font-semibold">Username</th>
              <th className="px-4 py-3 font-semibold">Role</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Account</th>
              <th className="px-4 py-3 font-semibold">Registered</th>
              <th className="px-4 py-3 font-semibold">Last Login</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {users.map((u) => {
              const isSelf = currentAdminId === u.id;
              return (
                <tr key={u.id} className="hover:bg-[var(--bg-elevated)]/60">
                  <td className="tabular-nums px-4 py-3 font-mono text-xs text-[var(--text-secondary)]">
                    USR-{String(u.id).padStart(4, '0')}
                  </td>
                  <td className="px-4 py-3 font-semibold text-[var(--text-primary)]">{u.username}</td>
                  <td className="px-4 py-3">
                    <Badge variant="info">{u.role}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={u.enabled ? 'success' : 'danger'}>
                      {u.enabled ? 'Active' : 'Disabled'}
                    </Badge>
                  </td>
                  <td className="tabular-nums px-4 py-3 text-xs text-[var(--text-secondary)]">
                    {u.financialAccountId
                      ? maskAccountReference(u.financialAccountId)
                      : '—'}
                  </td>
                  <td className="tabular-nums px-4 py-3 text-xs text-[var(--text-secondary)]">
                    {formatDateTime(u.createdAt)}
                  </td>
                  <td className="tabular-nums px-4 py-3 text-xs text-[var(--text-secondary)]">
                    {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : 'Never'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onInspect(u)}
                        leftIcon={<Eye className="h-3.5 w-3.5" />}
                      >
                        Details
                      </Button>
                      <Button
                        type="button"
                        variant={u.enabled ? 'outline' : 'primary'}
                        size="sm"
                        disabled={isSelf}
                        onClick={() => onRequestStatusChange(u, !u.enabled)}
                      >
                        {u.enabled ? 'Deactivate' : 'Activate'}
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="divide-y divide-[var(--border-subtle)] lg:hidden">
        {users.map((u) => {
          const isSelf = currentAdminId === u.id;
          return (
            <div key={u.id} className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-mono text-[var(--text-secondary)]">
                    USR-{String(u.id).padStart(4, '0')}
                  </p>
                  <p className="text-sm font-bold text-[var(--text-primary)]">{u.username}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge variant="info">{u.role}</Badge>
                  <Badge variant={u.enabled ? 'success' : 'danger'}>
                    {u.enabled ? 'Active' : 'Disabled'}
                  </Badge>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                <span>
                  Account:{' '}
                  {u.financialAccountId ? maskAccountReference(u.financialAccountId) : '—'}
                </span>
                <span>Last login: {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : 'Never'}</span>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" fullWidth onClick={() => onInspect(u)}>
                  Details
                </Button>
                <Button
                  type="button"
                  variant={u.enabled ? 'danger' : 'primary'}
                  size="sm"
                  fullWidth
                  disabled={isSelf}
                  onClick={() => onRequestStatusChange(u, !u.enabled)}
                >
                  {u.enabled ? 'Deactivate' : 'Activate'}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] px-4 py-3 text-xs text-[var(--text-secondary)]">
        <span>
          Page {page + 1} of {Math.max(1, totalPages)} ({totalElements} users)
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
