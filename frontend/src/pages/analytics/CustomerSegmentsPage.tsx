import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Eye, EyeOff, Info } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { AnalyticsFilters } from '@/components/analytics/AnalyticsFilters';
import { CustomerSegmentChart } from '@/components/charts/CustomerSegmentChart';
import { CustomerSegmentBadge } from '@/components/customers/CustomerSegmentBadge';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { Skeleton } from '@/components/ui/Skeleton';
import { usePrivacyMode } from '@/hooks/usePrivacyMode';
import { useCustomerSegments } from '@/hooks/useFraudAnalytics';
import { useCustomerInsights } from '@/hooks/useFinancialOverview';
import { resolveReportingPeriod, type AnalyticsPreset } from '@/utils/formatReportingPeriod';
import { formatCurrency } from '@/utils/formatCurrency';
import { formatPercentage } from '@/utils/formatPercentage';
import { formatSegmentLabel } from '@/utils/formatRiskScore';
import { downloadCsvFile } from '@/utils/exportCsv';

export function CustomerSegmentsPage() {
  const { hidden, togglePrivacy } = usePrivacyMode();
  const [preset, setPreset] = useState<AnalyticsPreset>('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const range = resolveReportingPeriod(preset, customStart, customEnd);
  const segQuery = useCustomerSegments(range.startDate, range.endDate);
  const insightsQuery = useCustomerInsights(range.startDate, range.endDate);
  const segments = segQuery.data?.segments ?? [];
  const ci = insightsQuery.data;
  const totalCustomers = ci?.totalCustomers ?? segments.reduce((sum, s) => sum + s.customerCount, 0);

  const chartData = segments.map((s) => ({
    ...s,
    label: formatSegmentLabel(s.segment),
  }));

  const handleExport = () => {
    if (hidden || segments.length === 0) return;
    downloadCsvFile(
      `customer-segments-${range.startDate}-to-${range.endDate}.csv`,
      ['Segment', 'Customer Count', 'Share (%)', 'Aggregate Value (INR)', 'Avg Transactions'],
      segments.map((s) => [
        formatSegmentLabel(s.segment),
        s.customerCount,
        s.customerPercentage.toFixed(2),
        s.aggregateTransactionValue.toFixed(2),
        s.averageTransactionCount.toFixed(2),
      ])
    );
  };

  return (
    <DashboardLayout title="Customer Segments" breadcrumb="Customer Intelligence">
      <DashboardHeader
        greeting="Customer Segmentation"
        subtitle={`Activity segmentation across ${totalCustomers} accounts (${range.startDate} to ${range.endDate})`}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={togglePrivacy}
            leftIcon={hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
          >
            {hidden ? 'Reveal' : 'Hide'}
          </Button>
        }
      />

      <div className="space-y-6">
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
            void segQuery.refetch();
            void insightsQuery.refetch();
          }}
          onExport={handleExport}
          privacyHidden={hidden}
          exportDisabled={segments.length === 0}
        />

        <Alert variant="info" title="Activity Segmentation Rules">
          <div className="flex items-start gap-2 text-xs">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              Segments classify accounts strictly by transaction frequency (High Activity ≥ 30,
              Moderate 10–29, Low 1–9, Inactive 0 with prior history, Insufficient Data otherwise).
              Activity level is separate from ML fraud risk and does not measure creditworthiness.
            </span>
          </div>
        </Alert>

        {ci && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
              <p className="text-xs text-[var(--text-secondary)]">Total Customers</p>
              <p className="tabular-nums mt-1 text-lg font-semibold text-[var(--text-primary)]">{ci.totalCustomers}</p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
              <p className="text-xs text-[var(--text-secondary)]">Active Customers</p>
              <p className="tabular-nums mt-1 text-lg font-semibold text-[var(--status-positive)]">
                {ci.activeCustomers} ({formatPercentage(ci.customerActivityPercentage)})
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
              <p className="text-xs text-[var(--text-secondary)]">Inactive / Insufficient</p>
              <p className="tabular-nums mt-1 text-lg font-semibold text-[var(--text-primary)]">
                {ci.inactiveCustomers} / {ci.insufficientDataCustomers}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
              <p className="text-xs text-[var(--text-secondary)]">Avg Balance</p>
              <p className="tabular-nums mt-1 text-lg font-semibold text-[var(--text-primary)]">
                {formatCurrency(ci.averageCustomerBalance, hidden)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
              <p className="text-xs text-[var(--text-secondary)]">Avg Outgoing Tx</p>
              <p className="tabular-nums mt-1 text-lg font-semibold text-[var(--text-primary)]">
                {formatCurrency(ci.averageOutgoingTransactionAmount, hidden)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
              <p className="text-xs text-[var(--text-secondary)]">Avg Incoming Tx</p>
              <p className="tabular-nums mt-1 text-lg font-semibold text-[var(--text-primary)]">
                {formatCurrency(ci.averageIncomingTransactionAmount, hidden)}
              </p>
            </div>
          </div>
        )}

        {segQuery.isError ? (
          <Alert variant="danger" title="Unable to load customer segmentation">
            Please try again.
          </Alert>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <CustomerSegmentChart segments={segments} isLoading={segQuery.isLoading} />
              </div>

              <div className="lg:col-span-7">
                <Card
                  title="Aggregate Value by Segment"
                  description="Settled transfer volume contributed per activity tier"
                  className="h-full"
                >
                  {segQuery.isLoading ? (
                    <Skeleton className="h-64 w-full" />
                  ) : segments.every((s) => s.aggregateTransactionValue === 0) ? (
                    <div className="flex h-64 items-center justify-center text-sm text-[var(--text-secondary)]">
                      No settled transaction value recorded across segments in this period.
                    </div>
                  ) : (
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={chartData}
                          layout="vertical"
                          margin={{ top: 6, right: 16, left: 16, bottom: 6 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" horizontal={false} />
                          <XAxis
                            type="number"
                            tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                            tickFormatter={(v: number) => (hidden ? '••••' : `₹${v}`)}
                          />
                          <YAxis
                            type="category"
                            dataKey="label"
                            width={120}
                            tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                          />
                          <Tooltip
                            formatter={(val) => [formatCurrency(Number(val), hidden), 'Aggregate Value']}
                            contentStyle={{
                              backgroundColor: 'var(--bg-surface)',
                              borderColor: 'var(--border-subtle)',
                              borderRadius: '10px',
                              color: 'var(--text-primary)',
                              fontSize: '12px',
                            }}
                          />
                          <Bar dataKey="aggregateTransactionValue" fill="#059669" radius={[0, 6, 6, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </Card>
              </div>
            </div>

            <Card title="Segment Summary" description={`Total accounts: ${totalCustomers}`}>
              {segQuery.isLoading ? (
                <Skeleton className="h-40 w-full" />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        <th className="pb-3 pr-4">Segment</th>
                        <th className="pb-3 pr-4 text-right">Accounts</th>
                        <th className="pb-3 pr-4 text-right">Share</th>
                        <th className="pb-3 pr-4 text-right">Aggregate Value</th>
                        <th className="pb-3 text-right">Avg Tx / Account</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {segments.map((s) => (
                        <tr key={s.segment}>
                          <td className="py-3 pr-4">
                            <CustomerSegmentBadge segment={s.segment} />
                          </td>
                          <td className="tabular-nums py-3 pr-4 text-right font-semibold text-[var(--text-primary)]">
                            {s.customerCount}
                          </td>
                          <td className="tabular-nums py-3 pr-4 text-right text-[var(--text-secondary)]">
                            {s.customerPercentage.toFixed(2)}%
                          </td>
                          <td className="tabular-nums py-3 pr-4 text-right font-semibold text-[var(--text-primary)]">
                            {formatCurrency(s.aggregateTransactionValue, hidden)}
                          </td>
                          <td className="tabular-nums py-3 text-right text-[var(--text-secondary)]">
                            {s.averageTransactionCount.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            {ci && (
              <Card
                title="Customer Transaction Concentration"
                description="Share of settled outgoing principal generated by top accounts (non-overlapping tiers in stacked bar)"
              >
                {(() => {
                  const top5Pct = ci.top5ConcentrationPercentage ?? 0;
                  const top10Pct = ci.top10ConcentrationPercentage ?? 0;
                  const rank6To10Pct = Math.max(0, Number((top10Pct - top5Pct).toFixed(2)));
                  const remainingPct = Math.max(0, Number((100 - top10Pct).toFixed(2)));
                  const remainingVal = Math.max(0, ci.totalOutgoingPrincipalValue - ci.top10CustomersOutgoingValue);
                  return (
                    <div className="space-y-4">
                      <div className="flex h-4 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                        <div
                          className="h-full bg-[#059669]"
                          style={{ width: `${Math.min(100, top5Pct)}%` }}
                          title={`Top 5: ${formatPercentage(top5Pct)}`}
                        />
                        <div
                          className="h-full bg-[#0284C7]"
                          style={{ width: `${Math.min(100, rank6To10Pct)}%` }}
                          title={`Ranked 6–10: ${formatPercentage(rank6To10Pct)}`}
                        />
                        <div
                          className="h-full bg-[#64748B]"
                          style={{ width: `${Math.min(100, remainingPct)}%` }}
                          title={`Remaining: ${formatPercentage(remainingPct)}`}
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                        <div className="rounded-lg border border-[var(--border-subtle)] p-3">
                          <div className="flex items-center justify-between font-semibold text-[var(--text-primary)]">
                            <span className="flex items-center gap-1.5">
                              <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
                              Top 5 Customers
                            </span>
                            <span className="tabular-nums">{formatPercentage(ci.top5ConcentrationPercentage)}</span>
                          </div>
                          <p className="tabular-nums mt-1 text-[var(--text-secondary)]">
                            {formatCurrency(ci.top5CustomersOutgoingValue, hidden)}
                          </p>
                        </div>

                        <div className="rounded-lg border border-[var(--border-subtle)] p-3">
                          <div className="flex items-center justify-between font-semibold text-[var(--text-primary)]">
                            <span className="flex items-center gap-1.5">
                              <span className="h-2.5 w-2.5 rounded-full bg-[#0284C7]" />
                              Top 10 Customers (Cumulative)
                            </span>
                            <span className="tabular-nums">{formatPercentage(ci.top10ConcentrationPercentage)}</span>
                          </div>
                          <p className="tabular-nums mt-1 text-[var(--text-secondary)]">
                            {formatCurrency(ci.top10CustomersOutgoingValue, hidden)} (6–10: {formatPercentage(rank6To10Pct)})
                          </p>
                        </div>

                        <div className="rounded-lg border border-[var(--border-subtle)] p-3">
                          <div className="flex items-center justify-between font-semibold text-[var(--text-primary)]">
                            <span className="flex items-center gap-1.5">
                              <span className="h-2.5 w-2.5 rounded-full bg-[#64748B]" />
                              Remaining Customers
                            </span>
                            <span className="tabular-nums">{formatPercentage(remainingPct)}</span>
                          </div>
                          <p className="tabular-nums mt-1 text-[var(--text-secondary)]">
                            {formatCurrency(remainingVal, hidden)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </Card>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
