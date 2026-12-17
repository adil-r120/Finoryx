import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Activity, ArrowDownLeft, ArrowUpRight, Gift, Wallet } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Card } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { Skeleton } from '@/components/ui/Skeleton';
import { FinancialSummaryCard } from '@/components/dashboard/FinancialSummaryCard';
import { CashFlowChart } from '@/components/charts/CashFlowChart';
import { ActivityHeatmap } from '@/components/charts/ActivityHeatmap';
import { CustomerSegmentBadge } from '@/components/customers/CustomerSegmentBadge';
import { PredictionStatusBadge } from '@/components/fraud/PredictionStatusBadge';
import { AnalyticsFilters } from '@/components/analytics/AnalyticsFilters';
import { useAuth } from '@/hooks/useAuth';
import { usePrivacyMode } from '@/hooks/usePrivacyMode';
import { analyticsService } from '@/services/analyticsService';
import { resolveReportingPeriod, type AnalyticsPreset } from '@/utils/formatReportingPeriod';
import { formatCurrency, maskAccountReference } from '@/utils/formatCurrency';
import { formatDateTime } from '@/utils/formatDate';
import { formatPercentage } from '@/utils/formatPercentage';
import { formatRiskScore } from '@/utils/formatRiskScore';
import { cn } from '@/utils/classNames';

type ProfileTab = 'overview' | 'activity' | 'risk';

export function CustomerProfilePage() {
  const { user } = useAuth();
  const { userId: paramId } = useParams<{ userId?: string }>();
  const { hidden } = usePrivacyMode();

  const [tab, setTab] = useState<ProfileTab>('overview');
  const [preset, setPreset] = useState<AnalyticsPreset>('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const targetAccountId =
    user?.role === 'ADMIN' && paramId ? Number(paramId) : user?.financialAccountId ?? null;

  const range = resolveReportingPeriod(preset, customStart, customEnd);

  const profileQuery = useQuery({
    queryKey: ['customer-360-profile', user?.id, targetAccountId, range.startDate, range.endDate],
    queryFn: () => analyticsService.getCustomerProfile(targetAccountId!, range.startDate, range.endDate),
    enabled: Boolean(user && targetAccountId !== null && !Number.isNaN(targetAccountId)),
    retry: 1,
  });

  const cashFlowQuery = useQuery({
    queryKey: ['customer-360-cashflow', user?.id, targetAccountId, range.startDate, range.endDate],
    queryFn: () =>
      analyticsService.getCustomerCashFlow(targetAccountId!, range.startDate, range.endDate, 'DAILY'),
    enabled: Boolean(user && targetAccountId !== null && !Number.isNaN(targetAccountId)),
    retry: 1,
  });

  if (!user) return null;

  const p = profileQuery.data;

  return (
    <DashboardLayout
      title={user.role === 'ADMIN' ? 'Customer 360' : 'My Analytics'}
      breadcrumb="Customer 360 Profile"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#059669]/15 text-base font-bold text-[#059669] dark:text-[#34D399]">
              {(p?.customerName ?? user.username).slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl font-bold text-[var(--text-primary)]">
                  {p?.customerName ?? user.username}
                </h2>
                {p && <CustomerSegmentBadge segment={p.customerSegment} />}
              </div>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Account {maskAccountReference(targetAccountId)} • Last activity:{' '}
                {formatDateTime(p?.mostRecentActivityAt)}
              </p>
            </div>
          </div>
        </div>

        <AnalyticsFilters
          preset={preset}
          customStart={customStart}
          customEnd={customEnd}
          onPresetChange={setPreset}
          onCustomDatesChange={(s, e) => {
            setCustomStart(s);
            setCustomEnd(e);
          }}
          onReset={() => {
            setPreset('30d');
            setCustomStart('');
            setCustomEnd('');
          }}
          onRefresh={() => {
            void profileQuery.refetch();
            void cashFlowQuery.refetch();
          }}
        />

        {profileQuery.isError && (
          <Alert variant="danger" title="Unable to load Customer 360 profile">
            Verify account permissions or try again.
          </Alert>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <FinancialSummaryCard
            label="Current Balance"
            value={formatCurrency(p?.currentBalance ?? 0, hidden)}
            icon={<Wallet className="h-4 w-4" />}
            isLoading={profileQuery.isLoading}
            isError={profileQuery.isError}
          />
          <FinancialSummaryCard
            label="Total Incoming"
            value={formatCurrency(p?.totalIncoming ?? 0, hidden)}
            icon={<ArrowDownLeft className="h-4 w-4" />}
            isLoading={profileQuery.isLoading}
            isError={profileQuery.isError}
          />
          <FinancialSummaryCard
            label="Total Outgoing"
            value={formatCurrency(p?.totalOutgoing ?? 0, hidden)}
            icon={<ArrowUpRight className="h-4 w-4" />}
            accentClass="bg-[var(--status-info-soft)] text-[var(--status-info)]"
            isLoading={profileQuery.isLoading}
            isError={profileQuery.isError}
          />
          <FinancialSummaryCard
            label="Net Financial Flow"
            value={formatCurrency(p?.netFlow ?? 0, hidden)}
            icon={<Activity className="h-4 w-4" />}
            isLoading={profileQuery.isLoading}
            isError={profileQuery.isError}
          />
          <FinancialSummaryCard
            label="Total Incentives"
            value={formatCurrency(p?.totalIncentives ?? 0, hidden)}
            icon={<Gift className="h-4 w-4" />}
            accentClass="bg-purple-500/15 text-purple-600 dark:text-purple-400"
            isLoading={profileQuery.isLoading}
            isError={profileQuery.isError}
          />
        </div>

        <div
          role="tablist"
          aria-label="Customer 360 sections"
          className="inline-flex flex-wrap gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-1"
        >
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'activity', label: 'Financial Activity' },
              { id: 'risk', label: 'Risk Insights' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'rounded-lg px-4 py-2 text-sm font-semibold transition-all',
                tab === t.id
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'overview' && (
          <Card title="Activity Summary" description={`Period: ${range.startDate} to ${range.endDate}`}>
            {profileQuery.isLoading ? (
              <Skeleton className="h-36 w-full" />
            ) : (
              <dl className="grid grid-cols-1 gap-3.5 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5">
                  <dt className="text-xs font-medium text-[var(--text-secondary)]">Total Transactions</dt>
                  <dd className="tabular-nums mt-1 text-base font-bold text-[var(--text-primary)]">{p?.transactionCount ?? 0}</dd>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5">
                  <dt className="text-xs font-medium text-[var(--text-secondary)]">Sent / Received</dt>
                  <dd className="tabular-nums mt-1 text-base font-semibold text-[var(--text-primary)]">
                    {p?.sentTransactionCount ?? 0} / {p?.receivedTransactionCount ?? 0}
                  </dd>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5">
                  <dt className="text-xs font-medium text-[var(--text-secondary)]">Active Days</dt>
                  <dd className="tabular-nums mt-1 text-base font-semibold text-[var(--text-primary)]">{p?.activeDays ?? 0}</dd>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5">
                  <dt className="text-xs font-medium text-[var(--text-secondary)]">Most Active Hour (UTC)</dt>
                  <dd className="tabular-nums mt-1 text-base font-semibold text-[var(--text-primary)]">
                    {p?.mostActiveHourUtc !== null && p?.mostActiveHourUtc !== undefined
                      ? `${String(p.mostActiveHourUtc).padStart(2, '0')}:00`
                      : 'N/A'}
                  </dd>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5">
                  <dt className="text-xs font-medium text-[var(--text-secondary)]">Average Outgoing</dt>
                  <dd className="tabular-nums mt-1 text-base font-semibold text-[var(--text-primary)]">
                    {formatCurrency(p?.averageOutgoingAmount ?? 0, hidden)}
                  </dd>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5">
                  <dt className="text-xs font-medium text-[var(--text-secondary)]">Largest Outgoing</dt>
                  <dd className="tabular-nums mt-1 text-base font-semibold text-[var(--text-primary)]">
                    {formatCurrency(p?.largestOutgoingTransaction ?? 0, hidden)}
                  </dd>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5">
                  <dt className="text-xs font-medium text-[var(--text-secondary)]">Largest Incoming</dt>
                  <dd className="tabular-nums mt-1 text-base font-semibold text-[var(--text-primary)]">
                    {formatCurrency(p?.largestIncomingTransaction ?? 0, hidden)}
                  </dd>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5">
                  <dt className="text-xs font-medium text-[var(--text-secondary)]">Last Settled Transfer</dt>
                  <dd className="mt-1 text-sm font-medium text-[var(--text-primary)]">{formatDateTime(p?.lastSuccessfulTransactionAt)}</dd>
                </div>
              </dl>
            )}
          </Card>
        )}

        {tab === 'activity' && (
          <div className="space-y-6">
            <CashFlowChart
              points={cashFlowQuery.data?.cashFlow ?? []}
              periodLabel={range.label}
              isLoading={cashFlowQuery.isLoading}
              isError={cashFlowQuery.isError}
              hidden={hidden}
              onRetry={() => void cashFlowQuery.refetch()}
            />
            <ActivityHeatmap
              points={cashFlowQuery.data?.cashFlow ?? []}
              isLoading={cashFlowQuery.isLoading}
            />
          </div>
        )}

        {tab === 'risk' && (
          <Card title="ML Monitoring Summary" description="Read-only risk monitoring indicators">
            {profileQuery.isLoading ? (
              <Skeleton className="h-32 w-full" />
            ) : (
              <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <dt className="text-xs text-[var(--text-secondary)]">Completed Predictions</dt>
                  <dd className="tabular-nums mt-1 font-bold text-[var(--text-primary)]">{p?.completedPredictions ?? 0}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--text-secondary)]">Suspicious Alerts</dt>
                  <dd className="tabular-nums mt-1 font-bold text-[var(--text-primary)]">{p?.suspiciousTransactions ?? 0}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--text-secondary)]">High-Risk Alerts</dt>
                  <dd className="tabular-nums mt-1 font-bold text-[var(--text-primary)]">{p?.highRiskTransactions ?? 0}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--text-secondary)]">Average Model Score</dt>
                  <dd className="tabular-nums mt-1 font-semibold text-[var(--text-primary)]">
                    {formatRiskScore(p?.averageRiskScore)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--text-secondary)]">Prediction Coverage</dt>
                  <dd className="tabular-nums mt-1 font-semibold text-[var(--text-primary)]">
                    {formatPercentage(p?.predictionCoverage)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--text-secondary)]">Latest Prediction Status</dt>
                  <dd className="mt-1">
                    <PredictionStatusBadge status={p?.latestPredictionStatus ?? 'NOT_EVALUATED'} />
                  </dd>
                </div>
              </dl>
            )}
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
