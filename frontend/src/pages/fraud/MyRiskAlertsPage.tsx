import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { Skeleton } from '@/components/ui/Skeleton';
import { RiskLevelBadge } from '@/components/fraud/RiskLevelBadge';
import { PredictionStatusBadge } from '@/components/fraud/PredictionStatusBadge';
import { usePrivacyMode } from '@/hooks/usePrivacyMode';
import { useMyRiskAlerts } from '@/hooks/useFraudAnalytics';
import { formatCurrency } from '@/utils/formatCurrency';
import { formatDateTime } from '@/utils/formatDate';

export function MyRiskAlertsPage() {
  const { hidden } = usePrivacyMode();
  const [page, setPage] = useState(0);
  const alertsQuery = useMyRiskAlerts(page, 15);

  const alerts = alertsQuery.data?.content ?? [];
  const totalPages = alertsQuery.data?.totalPages ?? 1;
  const totalAlerts = alertsQuery.data?.totalElements ?? alerts.length;
  const elevatedCount = alerts.filter(
    (a) => a.riskLevel === 'HIGH' || a.riskLevel === 'CRITICAL'
  ).length;

  return (
    <DashboardLayout title="Risk Alerts" breadcrumb="Account Monitoring">
      <DashboardHeader
        greeting="My Risk Alerts"
        subtitle="Personal transaction alerts flagged for review by automated monitoring."
      />

      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 shadow-[var(--shadow-card)]">
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              Flagged Alerts
            </p>
            <p className="tabular-nums mt-1 text-xl font-bold text-[var(--text-primary)]">
              {totalAlerts}
            </p>
          </div>
          <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 shadow-[var(--shadow-card)]">
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              High / Critical
            </p>
            <p className="tabular-nums mt-1 text-xl font-bold text-[var(--status-warning)]">
              {elevatedCount}
            </p>
          </div>
          <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 shadow-[var(--shadow-card)]">
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              Monitoring Mode
            </p>
            <p className="mt-1 text-xl font-bold text-[var(--accent-emerald)]">
              Non-Blocking
            </p>
          </div>
        </div>
        <Alert variant="info" title="Monitoring Notice">
          Automated monitoring flags unusual patterns for review. A flagged transaction does not
          confirm fraudulent activity, and your account transfers remain unaffected.
        </Alert>

        <Card title="Flagged Personal Transactions" description="Scoped strictly to your owned account">
          {alertsQuery.isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : alertsQuery.isError ? (
            <Alert variant="danger" title="Unable to load risk alerts">
              <div className="mt-2">
                <Button size="sm" variant="outline" onClick={() => void alertsQuery.refetch()}>
                  Retry
                </Button>
              </div>
            </Alert>
          ) : alerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--status-positive-soft)] text-[var(--status-positive)]">
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                No suspicious transactions were recorded for your account.
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                If any future transfer is flagged for review, it will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                      <th className="pb-3 pr-4">Transaction</th>
                      <th className="pb-3 pr-4">Date &amp; Time</th>
                      <th className="pb-3 pr-4">Risk Level</th>
                      <th className="pb-3 pr-4">Monitoring Status</th>
                      <th className="pb-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {alerts.map((a) => (
                      <tr key={a.transactionId}>
                        <td className="py-3 pr-4 font-mono text-xs text-[var(--text-primary)]">
                          {a.transactionId}
                        </td>
                        <td className="py-3 pr-4 text-xs text-[var(--text-secondary)]">
                          {formatDateTime(a.transactionDate)}
                        </td>
                        <td className="py-3 pr-4">
                          <RiskLevelBadge riskLevel={a.riskLevel} />
                        </td>
                        <td className="py-3 pr-4">
                          <PredictionStatusBadge status={a.predictionStatus} />
                        </td>
                        <td className="tabular-nums py-3 text-right font-semibold text-[var(--text-primary)]">
                          {formatCurrency(a.amount, hidden)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
                  <span className="text-[var(--text-secondary)]">
                    Page {page + 1} of {totalPages}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page <= 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page + 1 >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
}
