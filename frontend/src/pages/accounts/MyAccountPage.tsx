import { useState } from 'react';
import { Check, Copy, Eye, EyeOff, FileText, RefreshCw, ShieldCheck, UserCheck } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { PageHeader } from '@/components/layout/PageHeader';
import { ReportDownloadMenu } from '@/components/common/ReportDownloadMenu';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/hooks/useAuth';
import { usePrivacyMode } from '@/hooks/usePrivacyMode';
import { useAccountBalance } from '@/hooks/useAccountBalance';
import { analyticsService } from '@/services/analyticsService';
import { transactionService } from '@/services/transactionService';
import { downloadAccountStatementPdf, downloadMonthlySummaryPdf } from '@/utils/exportPdf';
import { formatCurrency, maskAccountReference } from '@/utils/formatCurrency';
import { formatDateTime } from '@/utils/formatDate';
import { resolveReportingPeriod } from '@/utils/formatReportingPeriod';

export function MyAccountPage() {
  const { user } = useAuth();
  const { hidden, togglePrivacy } = usePrivacyMode();
  const balanceQuery = useAccountBalance();
  const [copiedRef, setCopiedRef] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [reportFeedback, setReportFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [monthlyBusy, setMonthlyBusy] = useState(false);

  if (!user) return null;

  const isCustomer = user.role === 'CUSTOMER';
  const accountRef = maskAccountReference(user.financialAccountId);

  const handleCopyAccountRef = async () => {
    try {
      await navigator.clipboard.writeText(accountRef);
      setCopiedRef(true);
      window.setTimeout(() => setCopiedRef(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <DashboardLayout title="My Account" breadcrumb="Account Overview">
      <PageHeader
        title="My Account"
        description="View your account status, masked account reference, and balance details."
        actions={
          isCustomer ? (
            <div className="flex flex-wrap items-center gap-2">
              <ReportDownloadMenu
                label="Download Statement"
                privacyHidden={hidden}
                onFeedback={setReportFeedback}
                onDownloadPdf={async () => {
                  const range = resolveReportingPeriod('30d');
                  const txs = await transactionService.getMyTransactions();
                  const filtered = txs.filter((t) => {
                    const d = t.createdAt.slice(0, 10);
                    return d >= range.startDate && d <= range.endDate;
                  });
                  await downloadAccountStatementPdf({
                    accountId: user.financialAccountId,
                    currentBalance: balanceQuery.data?.balance ?? null,
                    balanceAsOf: new Date().toISOString(),
                    startDate: range.startDate,
                    endDate: range.endDate,
                    transactions: filtered,
                  });
                }}
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => void balanceQuery.refetch()}
                isLoading={balanceQuery.isFetching}
                leftIcon={<RefreshCw className="h-4 w-4" />}
              >
                Refresh Balance
              </Button>
            </div>
          ) : null
        }
      />

      {reportFeedback && (
        <Alert
          variant={reportFeedback.type === 'success' ? 'success' : 'danger'}
          title={reportFeedback.message}
          className="mb-4"
        >
          {reportFeedback.type === 'success' ? 'Check your browser downloads folder.' : 'Please try again.'}
        </Alert>
      )}

      {isCustomer && user.financialAccountId !== null && (
        <Card
          title="Monthly Financial Summary"
          description="Download a month-by-month PDF summary with previous-month comparison"
          className="mb-6"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="month"
                aria-label="Select reporting month"
                value={selectedMonth}
                max={new Date().toISOString().slice(0, 7)}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
              />
              <Button
                size="sm"
                variant="secondary"
                disabled={hidden || monthlyBusy}
                isLoading={monthlyBusy}
                title={hidden ? 'Reveal financial values before downloading summary' : undefined}
                leftIcon={<FileText className="h-3.5 w-3.5" />}
                onClick={async () => {
                  if (hidden || user.financialAccountId === null) return;
                  setMonthlyBusy(true);
                  setReportFeedback(null);
                  try {
                    const [yr, mo] = selectedMonth.split('-').map(Number);
                    const start = `${yr}-${String(mo).padStart(2, '0')}-01`;
                    const lastDay = new Date(Date.UTC(yr, mo, 0)).toISOString().slice(0, 10);
                    const todayStr = new Date().toISOString().slice(0, 10);
                    const end = lastDay > todayStr ? todayStr : lastDay;
                    const prevMonthDate = new Date(Date.UTC(yr, mo - 2, 1));
                    const prevStart = prevMonthDate.toISOString().slice(0, 10);
                    const prevEnd = new Date(Date.UTC(yr, mo - 1, 0)).toISOString().slice(0, 10);

                    const [curProf, prevProf, cashFlow] = await Promise.all([
                      analyticsService.getCustomerProfile(user.financialAccountId, start, end),
                      analyticsService.getCustomerProfile(user.financialAccountId, prevStart, prevEnd).catch(() => null),
                      analyticsService.getCustomerCashFlow(user.financialAccountId, start, end, 'DAILY'),
                    ]);

                    await downloadMonthlySummaryPdf({
                      monthLabel: `${start} to ${end}`,
                      monthTag: selectedMonth,
                      accountId: user.financialAccountId,
                      currentProfile: curProf,
                      previousProfile: prevProf,
                      cashFlow,
                    });
                    setReportFeedback({ type: 'success', message: 'Monthly summary PDF download started.' });
                  } catch {
                    setReportFeedback({ type: 'error', message: 'Unable to generate monthly summary PDF.' });
                  } finally {
                    setMonthlyBusy(false);
                  }
                }}
              >
                Download Monthly PDF
              </Button>
            </div>
          }
        >
          <p className="text-xs text-[var(--text-secondary)]">
            Includes total money received, transferred, incentives, net cash flow, activity segment,
            and comparison against the prior month.
          </p>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Profile Information" description="Your active MidasCore identity">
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
                Email Address
              </dt>
              <dd className="mt-1 truncate text-sm text-[var(--text-primary)]">{user.email}</dd>
            </div>

            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                Role
              </dt>
              <dd className="mt-1">
                <Badge variant="info">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  {user.role}
                </Badge>
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                Account Status
              </dt>
              <dd className="mt-1">
                <Badge variant={user.enabled ? 'success' : 'danger'}>
                  {user.enabled ? 'Active' : 'Disabled'}
                </Badge>
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                Member Since
              </dt>
              <dd className="mt-1 text-sm text-[var(--text-primary)]">
                {formatDateTime(user.createdAt)}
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

        <Card
          title="Financial Account"
          description={
            user.financialAccountId !== null
              ? 'Linked INR settlement account'
              : 'No linked financial account for this role'
          }
          actions={
            isCustomer ? (
              <button
                type="button"
                onClick={togglePrivacy}
                aria-label={hidden ? 'Reveal balance' : 'Hide balance'}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                {hidden ? <Eye className="h-4 w-4" aria-hidden="true" /> : <EyeOff className="h-4 w-4" aria-hidden="true" />}
              </button>
            ) : null
          }
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 px-4 py-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                  Account Reference
                </p>
                <p className="mt-1 font-mono text-sm font-semibold text-[var(--text-primary)]">
                  {accountRef}
                </p>
              </div>
              {user.financialAccountId !== null && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCopyAccountRef}
                  leftIcon={copiedRef ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                >
                  {copiedRef ? 'Copied' : 'Copy'}
                </Button>
              )}
            </div>

            {isCustomer && (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 px-4 py-4">
                <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                  Available Balance
                </p>
                {balanceQuery.isLoading ? (
                  <Skeleton className="mt-2 h-8 w-36" />
                ) : (
                  <p className="tabular-nums mt-1 text-2xl font-bold text-[var(--text-primary)]">
                    {formatCurrency(balanceQuery.data?.amount ?? 0, hidden)}
                  </p>
                )}
              </div>
            )}
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
