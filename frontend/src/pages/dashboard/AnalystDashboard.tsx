import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity, Eye, EyeOff, IndianRupee, ShieldAlert, TrendingUp } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { DateRangeFilter } from '@/components/dashboard/DateRangeFilter';
import { FinancialSummaryCard } from '@/components/dashboard/FinancialSummaryCard';
import { TransactionTrendChart } from '@/components/charts/TransactionTrendChart';
import { TransactionStatusChart } from '@/components/charts/TransactionStatusChart';
import { BusinessInsightsPanel } from '@/components/analytics/BusinessInsightsPanel';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { usePrivacyMode } from '@/hooks/usePrivacyMode';
import { useBusinessInsights, useFinancialOverview } from '@/hooks/useFinancialOverview';
import { analyticsService } from '@/services/analyticsService';
import { resolveDatePreset } from '@/utils/dateRange';
import { formatCurrency } from '@/utils/formatCurrency';
import type { DatePreset } from '@/types/account';

export function AnalystDashboard() {
  const { user } = useAuth();
  const { hidden, togglePrivacy } = usePrivacyMode();
  const [preset, setPreset] = useState<DatePreset>('30d');

  const range = resolveDatePreset(preset);
  const overviewQuery = useFinancialOverview(range.startDate, range.endDate);
  const businessInsightsQuery = useBusinessInsights(range.startDate, range.endDate);
  const trendsQuery = useQuery({
    queryKey: ['analyst-trends', range.startDate, range.endDate],
    queryFn: () => analyticsService.getTransactionTrends(range.startDate, range.endDate, 'DAILY'),
  });
  const statusQuery = useQuery({
    queryKey: ['analyst-status', range.startDate, range.endDate],
    queryFn: () => analyticsService.getTransactionStatus(range.startDate, range.endDate),
  });
  const comparisonQuery = useQuery({
    queryKey: ['analyst-comparison', range.startDate, range.endDate],
    queryFn: () => analyticsService.getComparison(range.startDate, range.endDate),
  });
  const fraudQuery = useQuery({
    queryKey: ['analyst-fraud', range.startDate, range.endDate],
    queryFn: () => analyticsService.getFraudOverview(range.startDate, range.endDate),
  });

  if (!user) return null;

  const ov = overviewQuery.data;
  const comp = comparisonQuery.data;
  const fraud = fraudQuery.data;

  return (
    <DashboardLayout title="Overview" breadcrumb="Financial & Risk Analytics">
      <DashboardHeader
        greeting="Analyst Workspace"
        subtitle={`Aggregate financial and fraud monitoring insights (${range.startDate} to ${range.endDate})`}
        actions={
          <>
            <DateRangeFilter value={preset} onChange={setPreset} />
            <Button
              variant="outline"
              size="sm"
              onClick={togglePrivacy}
              leftIcon={hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            >
              {hidden ? 'Reveal' : 'Hide'}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <FinancialSummaryCard
          label="Aggregate Volume"
          value={formatCurrency(ov?.totalTransactionValue ?? 0, hidden)}
          subtitle={`${ov?.successfulTransactions ?? 0} settled transfers`}
          icon={<IndianRupee className="h-4 w-4" aria-hidden="true" />}
          isLoading={overviewQuery.isLoading}
          isError={overviewQuery.isError}
        />

        <FinancialSummaryCard
          label="Average Transfer"
          value={formatCurrency(ov?.averageTransactionValue ?? 0, hidden)}
          subtitle={`${ov?.activeCustomers ?? 0} active customers`}
          icon={<Activity className="h-4 w-4" aria-hidden="true" />}
          accentClass="bg-[var(--status-info-soft)] text-[var(--status-info)]"
          isLoading={overviewQuery.isLoading}
          isError={overviewQuery.isError}
        />

        <FinancialSummaryCard
          label="Period Comparison"
          value={
            comp?.valueChangePercentage !== null && comp?.valueChangePercentage !== undefined
              ? `${comp.valueChangePercentage >= 0 ? '+' : ''}${comp.valueChangePercentage.toFixed(1)}%`
              : 'N/A'
          }
          subtitle={`Previous: ${formatCurrency(comp?.previousValue ?? 0, hidden)}`}
          icon={<TrendingUp className="h-4 w-4" aria-hidden="true" />}
          accentClass="bg-[var(--status-positive-soft)] text-[var(--status-positive)]"
          isLoading={comparisonQuery.isLoading}
          isError={comparisonQuery.isError}
        />

        <FinancialSummaryCard
          label="Monitoring Alerts"
          value={String(fraud?.suspiciousCount ?? ov?.suspiciousTransactions ?? 0)}
          subtitle={`Coverage: ${
            fraud?.predictionCoverage !== null && fraud?.predictionCoverage !== undefined
              ? `${fraud.predictionCoverage.toFixed(1)}%`
              : 'N/A'
          }`}
          icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
          accentClass="bg-[var(--status-warning-soft)] text-[var(--status-warning)]"
          isLoading={fraudQuery.isLoading}
          isError={fraudQuery.isError}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <TransactionTrendChart
            data={trendsQuery.data?.data ?? []}
            isLoading={trendsQuery.isLoading}
            hidden={hidden}
          />
        </div>
        <div className="lg:col-span-4">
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
        <Card title="Aggregate Scope Notice" description="Privacy-preserving analytical boundaries">
          <p className="text-sm text-[var(--text-secondary)]">
            Analyst access provides aggregate transaction volume, trends, period comparisons, and
            monitoring-only fraud metrics without exposing individual customer transfers or personal
            account balances.
          </p>
        </Card>
      </div>
    </DashboardLayout>
  );
}
