import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Gift,
  IndianRupee,
  Sparkles,
} from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { FinancialSummaryCard } from '@/components/dashboard/FinancialSummaryCard';
import { AnalyticsFilters } from '@/components/analytics/AnalyticsFilters';
import { BusinessInsightsPanel } from '@/components/analytics/BusinessInsightsPanel';
import { FinancialComparisonPanel } from '@/components/analytics/FinancialComparisonPanel';
import { TransactionBehaviourCharts } from '@/components/analytics/TransactionBehaviourCharts';
import { TransactionPerformance } from '@/components/analytics/TransactionPerformance';
import { TransactionTrendChart } from '@/components/charts/TransactionTrendChart';
import { CashFlowChart } from '@/components/charts/CashFlowChart';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { ReportDownloadMenu } from '@/components/common/ReportDownloadMenu';
import { useAuth } from '@/hooks/useAuth';
import { useOptionalAssistant } from '@/hooks/useAssistant';
import { usePrivacyMode } from '@/hooks/usePrivacyMode';
import {
  useBusinessInsights,
  useBusinessOverview,
  useCustomerInsights,
  useCustomerProfileAnalytics,
  useFinancialOverview,
  useTransactionPatterns,
} from '@/hooks/useFinancialOverview';
import { useCustomerSegments } from '@/hooks/useFraudAnalytics';
import { useCashFlow } from '@/hooks/useCashFlow';
import { analyticsService } from '@/services/analyticsService';
import { resolveReportingPeriod, type AnalyticsPreset } from '@/utils/formatReportingPeriod';
import { formatCurrency } from '@/utils/formatCurrency';
import { formatPercentage } from '@/utils/formatPercentage';
import { downloadCsvFile } from '@/utils/exportCsv';
import { downloadPlatformFinancialReportPdf } from '@/utils/exportPdf';

export function FinancialAnalyticsPage() {
  const { user } = useAuth();
  const assistant = useOptionalAssistant();
  const { hidden, togglePrivacy } = usePrivacyMode();
  const [preset, setPreset] = useState<AnalyticsPreset>('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [interval, setInterval] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY'>('DAILY');

  const range = resolveReportingPeriod(preset, customStart, customEnd);
  const isCustomer = user?.role === 'CUSTOMER';
  const isPlatformRole = user?.role === 'ADMIN' || user?.role === 'ANALYST';

  const custProfileQuery = useCustomerProfileAnalytics(range.startDate, range.endDate);
  const custCashFlowQuery = useCashFlow(range.startDate, range.endDate, interval);

  const overviewQuery = useFinancialOverview(range.startDate, range.endDate);
  const businessOverviewQuery = useBusinessOverview(range.startDate, range.endDate);
  const patternsQuery = useTransactionPatterns(range.startDate, range.endDate);
  const customerInsightsQuery = useCustomerInsights(range.startDate, range.endDate);
  const segmentsQuery = useCustomerSegments(range.startDate, range.endDate);
  const businessInsightsQuery = useBusinessInsights(range.startDate, range.endDate);
  const trendsQuery = useQuery({
    queryKey: ['analytics-trends', user?.role, range.startDate, range.endDate, interval],
    queryFn: () => analyticsService.getTransactionTrends(range.startDate, range.endDate, interval),
    enabled: isPlatformRole,
  });
  const statusQuery = useQuery({
    queryKey: ['analytics-status', user?.role, range.startDate, range.endDate],
    queryFn: () => analyticsService.getTransactionStatus(range.startDate, range.endDate),
    enabled: isPlatformRole,
  });
  const reasonsQuery = useQuery({
    queryKey: ['analytics-rejection-reasons', user?.role, range.startDate, range.endDate],
    queryFn: () => analyticsService.getRejectionReasons(range.startDate, range.endDate),
    enabled: isPlatformRole,
  });
  const comparisonQuery = useQuery({
    queryKey: ['analytics-comparison', user?.role, range.startDate, range.endDate],
    queryFn: () => analyticsService.getComparison(range.startDate, range.endDate),
    enabled: isPlatformRole,
  });

  if (!user) return null;

  const handleRefresh = () => {
    if (isCustomer) {
      void custProfileQuery.refetch();
      void custCashFlowQuery.refetch();
    } else {
      void overviewQuery.refetch();
      void businessOverviewQuery.refetch();
      void patternsQuery.refetch();
      void businessInsightsQuery.refetch();
      void trendsQuery.refetch();
      void statusQuery.refetch();
      void reasonsQuery.refetch();
      void comparisonQuery.refetch();
    }
  };

  const handleExport = () => {
    if (hidden) return;
    if (isCustomer) {
      const pts = custCashFlowQuery.data?.cashFlow ?? [];
      downloadCsvFile(
        `cash-flow-${range.startDate}-to-${range.endDate}.csv`,
        ['Period Start', 'Incoming (INR)', 'Outgoing (INR)', 'Incentives (INR)', 'Net Flow (INR)'],
        pts.map((p) => [p.periodStart, p.incomingAmount, p.outgoingAmount, p.incentiveAmount, p.netFlow])
      );
    } else {
      const pts = trendsQuery.data?.data ?? [];
      downloadCsvFile(
        `platform-trends-${range.startDate}-to-${range.endDate}.csv`,
        ['Period Start', 'Transaction Count', 'Transaction Value (INR)', 'Average Amount (INR)', 'Incentives (INR)'],
        pts.map((p) => [p.periodStart, p.transactionCount, p.transactionValue, p.averageAmount, p.incentiveAmount])
      );
    }
  };

  const ov = overviewQuery.data;
  const cp = custProfileQuery.data;

  return (
    <DashboardLayout title="Financial Analytics" breadcrumb="Financial Intelligence">
      <DashboardHeader
        greeting="Financial Analytics"
        subtitle={`${range.label} (${range.startDate} to ${range.endDate}, Asia/Kolkata)`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {assistant && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={<Sparkles className="h-4 w-4" />}
                onClick={() =>
                  assistant.openAssistant(
                    isCustomer
                      ? "Summarize this month's activity."
                      : 'Compare monthly financial performance.'
                  )
                }
              >
                Explain these trends
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={togglePrivacy}
              leftIcon={hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            >
              {hidden ? 'Reveal' : 'Hide'}
            </Button>
            {isPlatformRole && businessOverviewQuery.data && (
              <ReportDownloadMenu
                label="Download Report"
                privacyHidden={hidden}
                onDownloadCsv={() => handleExport()}
                onDownloadPdf={async () => {
                  if (!businessOverviewQuery.data) return;
                  await downloadPlatformFinancialReportPdf({
                    overview: businessOverviewQuery.data,
                    comparison: comparisonQuery.data,
                    patterns: patternsQuery.data,
                    customerInsights: customerInsightsQuery.data,
                    segments: segmentsQuery.data?.segments ?? [],
                    businessInsights: businessInsightsQuery.data,
                  });
                }}
              />
            )}
          </div>
        }
      />

      <div className="space-y-6">
        <AnalyticsFilters
          preset={preset}
          customStart={customStart}
          customEnd={customEnd}
          interval={interval}
          onPresetChange={setPreset}
          onCustomDatesChange={(s, e) => {
            setCustomStart(s);
            setCustomEnd(e);
          }}
          onIntervalChange={setInterval}
          onReset={() => {
            setPreset('30d');
            setCustomStart('');
            setCustomEnd('');
            setInterval('DAILY');
          }}
          onRefresh={handleRefresh}
          onExport={handleExport}
          privacyHidden={hidden}
          exportDisabled={
            isCustomer
              ? (custCashFlowQuery.data?.cashFlow.length ?? 0) === 0
              : (trendsQuery.data?.data.length ?? 0) === 0
          }
        />

        {isCustomer ? (
          <>
            {custProfileQuery.isError && (
              <Alert variant="danger" title="Unable to load personal analytics">
                Please try refreshing in a moment.
              </Alert>
            )}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 2xl:grid-cols-4">
              <FinancialSummaryCard
                label="Total Money Received"
                value={formatCurrency(cp?.totalIncoming ?? 0, hidden)}
                subtitle={`${cp?.receivedTransactionCount ?? 0} incoming transfers`}
                icon={<ArrowDownLeft className="h-4 w-4" />}
                isLoading={custProfileQuery.isLoading}
                isError={custProfileQuery.isError}
              />
              <FinancialSummaryCard
                label="Total Money Sent"
                value={formatCurrency(cp?.totalOutgoing ?? 0, hidden)}
                subtitle={`${cp?.sentTransactionCount ?? 0} outgoing transfers`}
                icon={<ArrowUpRight className="h-4 w-4" />}
                accentClass="bg-[var(--status-info-soft)] text-[var(--status-info)]"
                isLoading={custProfileQuery.isLoading}
                isError={custProfileQuery.isError}
              />
              <FinancialSummaryCard
                label="Net Cash Flow"
                value={formatCurrency(cp?.netFlow ?? 0, hidden)}
                subtitle={`${cp?.activeDays ?? 0} active days`}
                icon={<Activity className="h-4 w-4" />}
                isLoading={custProfileQuery.isLoading}
                isError={custProfileQuery.isError}
              />
              <FinancialSummaryCard
                label="Total Incentives"
                value={formatCurrency(cp?.totalIncentives ?? 0, hidden)}
                subtitle={range.label}
                icon={<Gift className="h-4 w-4" />}
                accentClass="bg-purple-500/15 text-purple-600 dark:text-purple-400"
                isLoading={custProfileQuery.isLoading}
                isError={custProfileQuery.isError}
              />
            </div>

            <CashFlowChart
              points={custCashFlowQuery.data?.cashFlow ?? []}
              periodLabel={range.label}
              isLoading={custCashFlowQuery.isLoading}
              isError={custCashFlowQuery.isError}
              hidden={hidden}
              onRetry={() => void custCashFlowQuery.refetch()}
            />
          </>
        ) : (
          <>
            {overviewQuery.isError && (
              <Alert variant="danger" title="Unable to load platform analytics">
                Please check backend connectivity and try again.
              </Alert>
            )}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 2xl:grid-cols-4">
              <FinancialSummaryCard
                label="Total Transaction Value"
                value={formatCurrency(ov?.totalTransactionValue ?? 0, hidden)}
                subtitle={`${ov?.activeCustomers ?? 0} active customers`}
                icon={<IndianRupee className="h-4 w-4" />}
                isLoading={overviewQuery.isLoading}
                isError={overviewQuery.isError}
              />
              <FinancialSummaryCard
                label="Successful Transactions"
                value={String(ov?.successfulTransactions ?? 0)}
                subtitle={`${ov?.totalTransactions ?? 0} total attempts`}
                icon={<CheckCircle2 className="h-4 w-4" />}
                accentClass="bg-[var(--status-positive-soft)] text-[var(--status-positive)]"
                isLoading={overviewQuery.isLoading}
                isError={overviewQuery.isError}
              />
              <FinancialSummaryCard
                label="Average Transaction Value"
                value={formatCurrency(ov?.averageTransactionValue ?? 0, hidden)}
                subtitle={`Highest: ${formatCurrency(ov?.highestTransaction ?? 0, hidden)}`}
                icon={<Activity className="h-4 w-4" />}
                accentClass="bg-[var(--status-info-soft)] text-[var(--status-info)]"
                isLoading={overviewQuery.isLoading}
                isError={overviewQuery.isError}
              />
              <FinancialSummaryCard
                label="Transaction Success Rate"
                value={formatPercentage(ov?.successRate)}
                subtitle={`Rejection rate: ${formatPercentage(ov?.rejectionRate)}`}
                icon={<CheckCircle2 className="h-4 w-4" />}
                isLoading={overviewQuery.isLoading}
                isError={overviewQuery.isError}
              />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <TransactionTrendChart
                  data={trendsQuery.data?.data ?? []}
                  isLoading={trendsQuery.isLoading}
                  hidden={hidden}
                />
              </div>
              <div className="lg:col-span-4">
                <FinancialComparisonPanel
                  comparison={comparisonQuery.data}
                  isLoading={comparisonQuery.isLoading}
                  isError={comparisonQuery.isError}
                  hidden={hidden}
                />
              </div>
            </div>

            <TransactionPerformance
              status={statusQuery.data}
              reasons={reasonsQuery.data ?? []}
              isLoading={statusQuery.isLoading || reasonsQuery.isLoading}
            />

            {businessOverviewQuery.data && (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                  <p className="text-xs text-[var(--text-secondary)]">Daily Avg Volume</p>
                  <p className="tabular-nums mt-1 text-base font-semibold text-[var(--text-primary)]">
                    {formatCurrency(businessOverviewQuery.data.averageDailyTransactionValue, hidden)}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                  <p className="text-xs text-[var(--text-secondary)]">Total Incentives</p>
                  <p className="tabular-nums mt-1 text-base font-semibold text-[var(--text-primary)]">
                    {formatCurrency(businessOverviewQuery.data.totalIncentives, hidden)}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                  <p className="text-xs text-[var(--text-secondary)]">Activity Rate</p>
                  <p className="tabular-nums mt-1 text-base font-semibold text-[var(--text-primary)]">
                    {formatPercentage(businessOverviewQuery.data.customerActivityRate)}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                  <p className="text-xs text-[var(--text-secondary)]">Failure Rate</p>
                  <p className="tabular-nums mt-1 text-base font-semibold text-[var(--text-primary)]">
                    {formatPercentage(businessOverviewQuery.data.transactionFailureRate)}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                  <p className="text-xs text-[var(--text-secondary)]">Incentive Ratio</p>
                  <p className="tabular-nums mt-1 text-base font-semibold text-[var(--text-primary)]">
                    {formatPercentage(businessOverviewQuery.data.incentiveToTransactionValueRatio)}
                  </p>
                </div>
              </div>
            )}

            <TransactionBehaviourCharts
              patterns={patternsQuery.data}
              isLoading={patternsQuery.isLoading}
              hidden={hidden}
            />

            <BusinessInsightsPanel
              insights={businessInsightsQuery.data?.insights ?? []}
              isLoading={businessInsightsQuery.isLoading}
              isError={businessInsightsQuery.isError}
              hidden={hidden}
            />
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
