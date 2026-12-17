import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Alert } from '@/components/ui/Alert';
import { UserSummaryCards } from '@/components/admin/UserSummaryCards';
import { UserFilters } from '@/components/admin/UserFilters';
import { UserTable } from '@/components/admin/UserTable';
import { UserDetailsDrawer } from '@/components/admin/UserDetailsDrawer';
import { UserStatusDialog } from '@/components/admin/UserStatusDialog';
import { useAuth } from '@/hooks/useAuth';
import {
  useAccountStatusMutation,
  useAdminUsers,
  useAdminUsersSummary,
} from '@/hooks/useAdminUsers';
import { getErrorMessage } from '@/utils/getErrorMessage';
import type { AdminUserDto } from '@/types/admin';
import { ROLE_PRIVILEGES_BY_ROLE, ROLE_PRIVILEGE_LABELS, type UserRole } from '@/types/auth';

export function UserManagementPage() {
  const { user: currentUser } = useAuth();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('ALL');
  const [status, setStatus] = useState<'ALL' | 'ACTIVE' | 'DISABLED'>('ALL');
  const [sortBy, setSortBy] = useState('id');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);

  const [inspectedUser, setInspectedUser] = useState<AdminUserDto | null>(null);
  const [pendingStatusChange, setPendingStatusChange] = useState<{
    user: AdminUserDto;
    targetEnabled: boolean;
  } | null>(null);
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'danger';
    message: string;
  } | null>(null);

  const enabledParam = status === 'ALL' ? null : status === 'ACTIVE';

  const summaryQuery = useAdminUsersSummary();
  const usersQuery = useAdminUsers({
    page,
    size,
    role,
    enabled: enabledParam,
    search,
    sortBy,
    sortDir: sortBy === 'createdAt' || sortBy === 'lastLoginAt' ? 'desc' : 'asc',
  });
  const statusMutation = useAccountStatusMutation();

  const handleRefresh = () => {
    void summaryQuery.refetch();
    void usersQuery.refetch();
  };

  const handleConfirmStatusChange = async () => {
    if (!pendingStatusChange) return;
    const { user, targetEnabled } = pendingStatusChange;
    try {
      const updated = await statusMutation.mutateAsync({
        id: user.id,
        enabled: targetEnabled,
      });
      setPendingStatusChange(null);
      if (inspectedUser?.id === updated.id) {
        setInspectedUser(updated);
      }
      setFeedback({
        variant: 'success',
        message: `${updated.username} has been ${updated.enabled ? 'activated' : 'deactivated'}.`,
      });
    } catch (err) {
      setPendingStatusChange(null);
      setFeedback({
        variant: 'danger',
        message: getErrorMessage(err),
      });
    }
  };

  return (
    <DashboardLayout title="User Management" breadcrumb="Administration">
      <DashboardHeader
        greeting="User Management"
        subtitle="Review registered identities, role assignments, and account access status."
      />

      <div className="space-y-6">
        <UserSummaryCards
          summary={summaryQuery.data}
          isLoading={summaryQuery.isLoading}
          isError={summaryQuery.isError}
        />

        {feedback && (
          <Alert
            variant={feedback.variant}
            title={feedback.variant === 'success' ? 'Status updated' : 'Action blocked'}
          >
            <div className="flex items-center justify-between gap-2">
              <span>{feedback.message}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-xs font-semibold underline"
              >
                Dismiss
              </button>
            </div>
          </Alert>
        )}

        <UserFilters
          search={search}
          role={role}
          status={status}
          sortBy={sortBy}
          size={size}
          isRefreshing={usersQuery.isFetching || summaryQuery.isFetching}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(0);
          }}
          onRoleChange={(val) => {
            setRole(val);
            setPage(0);
          }}
          onStatusChange={(val) => {
            setStatus(val);
            setPage(0);
          }}
          onSortChange={(val) => {
            setSortBy(val);
            setPage(0);
          }}
          onSizeChange={(val) => {
            setSize(val);
            setPage(0);
          }}
          onReset={() => {
            setSearch('');
            setRole('ALL');
            setStatus('ALL');
            setSortBy('id');
            setSize(20);
            setPage(0);
          }}
          onRefresh={handleRefresh}
        />

        {usersQuery.isError ? (
          <Alert variant="danger" title="Unable to load user directory">
            Please verify administrator permissions and try refreshing.
          </Alert>
        ) : (
          <Card
            title="User Directory"
            description={`${usersQuery.data?.totalElements ?? 0} matching accounts`}
          >
            <UserTable
              users={(usersQuery.data?.content ?? []).filter((u) => u.role !== 'ANALYST')}
              currentAdminId={currentUser?.id}
              isLoading={usersQuery.isLoading}
              page={usersQuery.data?.number ?? 0}
              totalPages={usersQuery.data?.totalPages ?? 1}
              totalElements={usersQuery.data?.totalElements ?? 0}
              onPageChange={setPage}
              onInspect={setInspectedUser}
              onRequestStatusChange={(u, targetEnabled) => {
                setFeedback(null);
                setPendingStatusChange({ user: u, targetEnabled });
              }}
            />
          </Card>
        )}

        <Card
          title="Role Privileges Reference"
          description="Configured permissions enforced per role across MidasCore"
        >
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {(['ADMIN', 'CUSTOMER'] as UserRole[]).map((r) => (
              <div
                key={r}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 p-3.5"
              >
                <div className="mb-2.5 flex items-center justify-between">
                  <Badge variant={r === 'ADMIN' ? 'warning' : 'neutral'}>
                    {r}
                  </Badge>
                  <span className="text-[11px] text-[var(--text-secondary)]">
                    {ROLE_PRIVILEGES_BY_ROLE[r].length} privileges
                  </span>
                </div>
                <ul className="space-y-1.5 text-xs">
                  {ROLE_PRIVILEGES_BY_ROLE[r].map((priv) => (
                    <li key={priv} className="flex items-start gap-1.5 text-[var(--text-secondary)]">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#059669]" aria-hidden="true" />
                      <span>{ROLE_PRIVILEGE_LABELS[priv] ?? priv}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <UserDetailsDrawer
        user={inspectedUser}
        currentAdminId={currentUser?.id}
        onClose={() => setInspectedUser(null)}
        onRequestStatusChange={(u, targetEnabled) => {
          setFeedback(null);
          setPendingStatusChange({ user: u, targetEnabled });
        }}
      />

      <UserStatusDialog
        user={pendingStatusChange?.user ?? null}
        targetEnabled={pendingStatusChange?.targetEnabled ?? true}
        isSubmitting={statusMutation.isPending}
        onConfirm={() => void handleConfirmStatusChange()}
        onCancel={() => setPendingStatusChange(null)}
      />
    </DashboardLayout>
  );
}
