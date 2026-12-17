import { useQuery } from '@tanstack/react-query';
import { RefreshCw, ShieldCheck, UserCheck, Wallet } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { profileService } from '@/services/profileService';
import { formatCurrency } from '@/utils/formatCurrency';
import { formatDateTime } from '@/utils/formatDate';
import { getErrorMessage } from '@/utils/getErrorMessage';
import type { UserRole } from '@/types/auth';

const ROLE_TITLES: Record<UserRole, { page: string; workspace: string; summary: string }> = {
  CUSTOMER: {
    page: 'Customer Overview',
    workspace: 'Personal Financial Workspace',
    summary: 'View your linked account balance, session status, and upcoming transaction modules.',
  },
  ADMIN: {
    page: 'Administrator Overview',
    workspace: 'Platform Administration Workspace',
    summary: 'Centralized oversight for platform operations, security audit logs, and user governance.',
  },
  ANALYST: {
    page: 'Analyst Overview',
    workspace: 'Financial & Risk Analytics Workspace',
    summary: 'Aggregate-only analytical workspace for transaction trends, segmentation, and fraud monitoring.',
  },
};

export function DashboardHome() {
  const { user } = useAuth();

  const isCustomer = user?.role === 'CUSTOMER';
  const hasLinkedAccount = Boolean(user?.financialAccountId);

  const balanceQuery = useQuery({
    queryKey: ['account-balance', user?.id],
    queryFn: () => profileService.getMyBalance(),
    enabled: Boolean(isCustomer && hasLinkedAccount),
    retry: 1,
  });

  if (!user) {
    return null;
  }

  const meta = ROLE_TITLES[user.role];

  return (
    <DashboardLayout title={meta.page} breadcrumb={meta.workspace}>
      <PageHeader
        title={`Welcome, ${user.username}`}
        description={meta.summary}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {isCustomer && (
          <Card
            title="Account Balance"
            description={
              hasLinkedAccount
                ? `Linked Financial Account #${user.financialAccountId}`
                : 'No financial account linked'
            }
            actions={
              hasLinkedAccount ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => balanceQuery.refetch()}
                  isLoading={balanceQuery.isFetching}
                  leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                >
                  Refresh
                </Button>
              ) : null
            }
          >
            {!hasLinkedAccount ? (
              <Alert variant="info">
                Your profile does not have a linked financial account yet.
              </Alert>
            ) : balanceQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-9 w-40" />
                <Skeleton className="h-4 w-28" />
              </div>
            ) : balanceQuery.isError ? (
              <Alert variant="danger" title="Balance unavailable">
                {getErrorMessage(balanceQuery.error, 'Unable to load account balance.')}
              </Alert>
            ) : (
              <div>
                <p className="tabular-nums text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-[36px]">
                  {formatCurrency(balanceQuery.data?.amount ?? 0)}
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <Badge variant="success">Active Account</Badge>
                  <span className="text-xs text-[var(--text-secondary)]">
                    Available balance
                  </span>
                </div>
              </div>
            )}
          </Card>
        )}

        {user.role === 'ADMIN' && (
          <Card
            title="Platform Administration"
            description="Role-restricted administrative workspace"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="space-y-1.5">
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Administrative privileges active
                </p>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  Platform-wide analytics, user management, and security audit modules will appear
                  here as subsequent frontend phases are enabled.
                </p>
              </div>
            </div>
          </Card>
        )}

        {user.role === 'ANALYST' && (
          <Card
            title="Aggregate Analytics Scope"
            description="Privacy-preserving analytical workspace"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--status-info-soft)] text-[var(--status-info)]">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="space-y-1.5">
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Aggregate-only data access
                </p>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  Analysts access anonymized platform trends, customer segments, and fraud monitoring
                  metrics without direct access to personal customer transfers.
                </p>
              </div>
            </div>
          </Card>
        )}

        <Card
          title="Authenticated Profile"
          description="Verified via /api/auth/me"
          className="lg:col-span-2"
        >
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                Username
              </dt>
              <dd className="mt-1 flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <UserCheck className="h-4 w-4 text-[var(--accent-emerald)]" aria-hidden="true" />
                <span>{user.username}</span>
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                Email
              </dt>
              <dd className="mt-1 truncate text-sm font-medium text-[var(--text-primary)]">
                {user.email}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                Assigned Role
              </dt>
              <dd className="mt-1">
                <Badge variant="info">{user.role}</Badge>
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                Last Sign-In
              </dt>
              <dd className="mt-1 text-sm text-[var(--text-primary)]">
                {formatDateTime(user.lastLoginAt)}
              </dd>
            </div>
          </dl>
        </Card>
      </div>
    </DashboardLayout>
  );
}
