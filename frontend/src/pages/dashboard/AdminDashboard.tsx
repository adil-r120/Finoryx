import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, IndianRupee, ShieldAlert, Users } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { DateRangeFilter } from '@/components/dashboard/DateRangeFilter';
import { FinancialSummaryCard } from '@/components/dashboard/FinancialSummaryCard';
import { TransactionTrendChart } from '@/components/charts/TransactionTrendChart';
import { TransactionStatusChart } from '@/components/charts/TransactionStatusChart';
import { RecentTransactions } from '@/components/transactions/RecentTransactions';
import { TransactionDetailsDrawer } from '@/components/transactions/TransactionDetailsDrawer';
import { BusinessInsightsPanel } from '@/components/analytics/BusinessInsightsPanel';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { usePrivacyMode } from '@/hooks/usePrivacyMode';
import { useBusinessInsights, useFinancialOverview } from '@/hooks/useFinancialOverview';
import { useTransactions } from '@/hooks/useTransactions';
import { analyticsService } from '@/services/analyticsService';
import { resolveDatePreset } from '@/utils/dateRange';
import { formatCurrency } from '@/utils/formatCurrency';
import { formatChangePercentage } from '@/utils/formatPercentage';
import type { DatePreset } from '@/types/account';
import type { TransactionRecordDto } from '@/types/transaction';

export function AdminDashboard() {
  const { user } = useAuth();
  const { hidden } = usePrivacyMode();
  const [preset, setPreset] = useState<DatePreset>('30d');
  const [selectedTx, setSelectedTx] = useState<TransactionRecordDto | null>(null);

  const range = resolveDatePreset(preset);
  const overviewQuery = useFinancialOverview(range.startDate, range.endDate);
  const comparisonQuery = useQuery({
    queryKey: ['admin-comparison', range.startDate, range.endDate],
    queryFn: () => analyticsService.getComparison(range.startDate, range.endDate),
  });
  const businessInsightsQuery = useBusinessInsights(range.startDate, range.endDate);
  const trendsQuery = useQuery({
    queryKey: ['admin-trends', range.startDate, range.endDate],
    queryFn: () => analyticsService.getTransactionTrends(range.startDate, range.endDate, 'DAILY'),
  });
  const statusQuery = useQuery({
    queryKey: ['admin-status', range.startDate, range.endDate],
    queryFn: () => analyticsService.getTransactionStatus(range.startDate, range.endDate),
  });
  const txQuery = useTransactions(0, 20);

  if (!user) return null;

  const ov = overviewQuery.data;
  const comp = comparisonQuery.data;

  return (
    <DashboardLayout title="Overview" breadcrumb="Platform Administration">
      <DashboardHeader
        greeting={`Administrator Overview`}
        subtitle={`Platform financial metrics for ${range.label.toLowerCase()} (${range.startDate} to ${range.endDate})`}
        actions={
          <>
            <DateRangeFilter value={preset} onChange={setPreset} />
            <Link to="/fraud-monitoring">
              <Button variant="outline" size="sm">
                <span>Fraud Monitoring</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          </>
        }
      />

      {overviewQuery.isError && (
        <Alert variant="danger" title="Unable to load platform overview" className="mb-6">
          Check backend connectivity and try again.
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <FinancialSummaryCard
          label="Transfer Volume"
          value={formatCurrency(ov?.totalTransactionValue ?? 0, hidden)}
          subtitle={`${ov?.successfulTransactions ?? 0} successful • ${formatChangePercentage(comp?.valueChangePercentage ?? null)} vs prev`}
          icon={<IndianRupee className="h-4 w-4" aria-hidden="true" />}
          isLoading={overviewQuery.isLoading}
          isError={overviewQuery.isError}
        />

        <FinancialSummaryCard
          label="Registered Accounts"
          value={String(ov?.totalAccounts ?? 0)}
          subtitle={`${ov?.activeCustomers ?? 0} active in period`}
          icon={<Users className="h-4 w-4" aria-hidden="true" />}
          accentClass="bg-[var(--status-info-soft)] text-[var(--status-info)]"
          isLoading={overviewQuery.isLoading}
          isError={overviewQuery.isError}
        />

        <FinancialSummaryCard
          label="Success Rate"
          value={ov?.successRate !== null && ov?.successRate !== undefined ? `${ov.successRate.toFixed(1)}%` : 'N/A'}
          subtitle={`${ov?.rejectedTransactions ?? 0} rejected, ${ov?.failedTransactions ?? 0} failed`}
          icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
          accentClass="bg-[var(--status-positive-soft)] text-[var(--status-positive)]"
          isLoading={overviewQuery.isLoading}
          isError={overviewQuery.isError}
        />

        <FinancialSummaryCard
          label="Suspicious Alerts"
          value={String(ov?.suspiciousTransactions ?? 0)}
          subtitle={`Incentives: ${formatCurrency(ov?.totalIncentives ?? 0, hidden)}`}
          icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
          accentClass="bg-[var(--status-warning-soft)] text-[var(--status-warning)]"
          isLoading={overviewQuery.isLoading}
          isError={overviewQuery.isError}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          <TransactionTrendChart
            data={trendsQuery.data?.data ?? []}
            isLoading={trendsQuery.isLoading}
            hidden={hidden}
          />
        </div>
        <div className="min-w-0 lg:col-span-4">
          <TransactionStatusChart status={statusQuery.data} isLoading={statusQuery.isLoading} />
        </div>
      </div>

      <div className="mt-6">
        <BusinessInsightsPanel
          insights={businessInsightsQuery.data?.insights ?? []}
          isLoading={businessInsightsQuery.isLoading}
          isError={businessInsightsQuery.isError}
          hidden={hidden}
        />
      </div>

      <div className="mt-6">
        <RecentTransactions
          transactions={txQuery.data ?? []}
          ownedAccountId={null}
          isLoading={txQuery.isLoading}
          isError={txQuery.isError}
          hidden={hidden}
          onSelect={setSelectedTx}
          onRetry={() => void txQuery.refetch()}
        />
      </div>

      <TransactionDetailsDrawer
        transaction={selectedTx}
        ownedAccountId={null}
        hidden={hidden}
        onClose={() => setSelectedTx(null)}
      />
    </DashboardLayout>
  );
}
