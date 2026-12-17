import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, AlertTriangle, CheckCircle2, Cpu, Eye, EyeOff, IndianRupee } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { FinancialSummaryCard } from '@/components/dashboard/FinancialSummaryCard';
import { AnalyticsFilters } from '@/components/analytics/AnalyticsFilters';
import { RiskDistributionChart } from '@/components/charts/RiskDistributionChart';
import { FraudTrendChart } from '@/components/charts/FraudTrendChart';
import { FraudAlertsTable } from '@/components/fraud/FraudAlertsTable';
import { FraudDetailsDrawer } from '@/components/fraud/FraudDetailsDrawer';
import { ReportDownloadMenu } from '@/components/common/ReportDownloadMenu';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/hooks/useAuth';
import { usePrivacyMode } from '@/hooks/usePrivacyMode';
import {
  useFraudOverview,
  useFraudPredictions,
  useFraudTrends,
  useRiskDistribution,
} from '@/hooks/useFraudAnalytics';
import { resolveReportingPeriod, type AnalyticsPreset } from '@/utils/formatReportingPeriod';
import { formatCurrency } from '@/utils/formatCurrency';
import { formatPercentage } from '@/utils/formatPercentage';
import { formatRiskScore } from '@/utils/formatRiskScore';
import { downloadCsvFile } from '@/utils/exportCsv';
import { downloadFraudMonitoringReportPdf } from '@/utils/exportPdf';
import type { FraudPredictionDto, FraudPredictionStatusType } from '@/types/fraud';

export function FraudMonitoringPage() {
  const { user } = useAuth();
  const { hidden, togglePrivacy } = usePrivacyMode();

  const [preset, setPreset] = useState<AnalyticsPreset>('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [interval, setInterval] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY'>('DAILY');

  const [riskFilter, setRiskFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<FraudPredictionStatusType | ''>('');
  const [page, setPage] = useState(0);
  const [selectedPrediction, setSelectedPrediction] = useState<FraudPredictionDto | null>(null);

  const range = resolveReportingPeriod(preset, customStart, customEnd);
  const overviewQuery = useFraudOverview(range.startDate, range.endDate);
  const trendsQuery = useFraudTrends(range.startDate, range.endDate, interval);
  const distQuery = useRiskDistribution(range.startDate, range.endDate);
  const predictionsQuery = useFraudPredictions(
    page,
    15,
    riskFilter,
    statusFilter === '' ? undefined : statusFilter
  );

  if (!user) return null;

  const isAdmin = user.role === 'ADMIN';
  const ov = overviewQuery.data;
  const predictions = predictionsQuery.data?.content ?? [];
  const totalPages = predictionsQuery.data?.totalPages ?? 1;

  const handleExport = () => {
    if (hidden) return;
    if (isAdmin && predictions.length > 0) {
      downloadCsvFile(
        `fraud-predictions-page-${page + 1}.csv`,
        ['Transaction ID', 'Evaluated At', 'Model Score', 'Risk Level', 'Suspicious', 'Status'],
        predictions.map((p) => [
          p.transactionId,
          p.createdAt,
          formatRiskScore(p.riskScore),
          p.riskLevel,
          p.suspicious ? 'Yes' : 'No',
          p.predictionStatus,
        ])
      );
      return;
    }

    const dist = distQuery.data?.riskDistribution ?? [];
    downloadCsvFile(
      `risk-distribution-${range.startDate}-to-${range.endDate}.csv`,
      ['Risk Level', 'Count', 'Percentage (%)'],
      dist.map((d) => [d.riskLevel, d.count, d.percentage !== null ? d.percentage.toFixed(2) : ''])
    );
  };

  return (
    <DashboardLayout title="Fraud Monitoring" breadcrumb="ML Risk Intelligence">
      <DashboardHeader
        greeting="Fraud Monitoring & Risk Intelligence"
        subtitle={`Non-blocking ML risk monitoring (${range.startDate} to ${range.endDate})`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/model-performance"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <Cpu className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
              Model Performance
            </Link>
            <Badge variant="info">ML monitoring</Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={togglePrivacy}
              leftIcon={hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            >
              {hidden ? 'Reveal' : 'Hide'}
            </Button>
            <ReportDownloadMenu
              label="Download Report"
              disabled={!ov}
              privacyHidden={hidden}
              onDownloadCsv={() => handleExport()}
              onDownloadPdf={async () => {
                if (!ov) return;
                await downloadFraudMonitoringReportPdf(ov, range.startDate, range.endDate);
              }}
            />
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
          onRefresh={() => {
            void overviewQuery.refetch();
            void trendsQuery.refetch();
            void distQuery.refetch();
            if (isAdmin) void predictionsQuery.refetch();
          }}
          onExport={handleExport}
          privacyHidden={hidden}
        />

        <Alert variant="info" title="Monitoring Mode Notice">
          Risk scores are uncalibrated model scores (not guaranteed fraud probabilities) and require
          review. Flagged amounts represent suspicious volume under review, not confirmed financial
          losses. Unavailable predictions are tracked separately and never classified as low risk.
          {(ov?.syntheticDemoPredictions ?? 0) > 0 && (
            <span className="mt-1 block font-medium">
              Demo source note: {ov?.syntheticDemoPredictions} synthetic demo fixture predictions and{' '}
              {ov?.mlServicePredictions ?? 0} live ML service predictions are in this window.
            </span>
          )}
        </Alert>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <FinancialSummaryCard
            label="Eligible Transactions"
            value={String(ov?.totalEligibleTransactions ?? ov?.totalPredictions ?? 0)}
            subtitle={`${ov?.completedPredictions ?? 0} completed • ${ov?.transactionsWithoutPredictionRecords ?? 0} missing`}
            icon={<Activity className="h-4 w-4" />}
            isLoading={overviewQuery.isLoading}
            isError={overviewQuery.isError}
          />
          <FinancialSummaryCard
            label="Suspicious Flagged"
            value={String(ov?.suspiciousTransactions ?? ov?.suspiciousCount ?? 0)}
            subtitle={`Suspicious rate: ${formatPercentage(ov?.suspiciousRate)}`}
            icon={<AlertTriangle className="h-4 w-4" />}
            accentClass="bg-[var(--status-warning-soft)] text-[var(--status-warning)]"
            isLoading={overviewQuery.isLoading}
            isError={overviewQuery.isError}
          />
          <FinancialSummaryCard
            label="Prediction Coverage"
            value={formatPercentage(ov?.predictionCoverage)}
            subtitle={`${ov?.unavailablePredictions ?? 0} unavailable • ${ov?.notEvaluatedPredictions ?? 0} not evaluated`}
            icon={<CheckCircle2 className="h-4 w-4" />}
            isLoading={overviewQuery.isLoading}
            isError={overviewQuery.isError}
          />
          <FinancialSummaryCard
            label="Flagged Value"
            value={formatCurrency(ov?.suspiciousSettledAmount ?? 0, hidden)}
            subtitle={`${formatPercentage(ov?.suspiciousTransactionValuePercentage)} of settled • Avg score: ${formatRiskScore(ov?.averageRiskScore)}`}
            icon={<IndianRupee className="h-4 w-4" />}
            isLoading={overviewQuery.isLoading}
            isError={overviewQuery.isError}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <RiskDistributionChart
              distribution={distQuery.data?.riskDistribution ?? []}
              isLoading={distQuery.isLoading}
            />
          </div>
          <div className="lg:col-span-7">
            <FraudTrendChart
              trends={trendsQuery.data?.trends ?? []}
              isLoading={trendsQuery.isLoading}
            />
          </div>
        </div>

        {isAdmin && (
          <Card
            title="Prediction Records"
            description="Filter and inspect individual ML fraud monitoring records"
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter by risk level"
                  value={riskFilter}
                  onChange={(e) => {
                    setRiskFilter(e.target.value);
                    setPage(0);
                  }}
                  className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
                >
                  <option value="ALL">All risk levels</option>
                  <option value="HIGH">High</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="LOW">Low</option>
                  <option value="UNAVAILABLE">Unavailable</option>
                </select>
                <select
                  aria-label="Filter by prediction status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value as FraudPredictionStatusType | '');
                    setPage(0);
                  }}
                  className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
                >
                  <option value="">All statuses</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="UNAVAILABLE">Unavailable</option>
                  <option value="NOT_EVALUATED">Not Evaluated</option>
                </select>
              </div>
            }
          >
            {predictionsQuery.isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : predictionsQuery.isError ? (
              <Alert variant="danger" title="Unable to load prediction records">
                Please try again.
              </Alert>
            ) : predictions.length === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--text-secondary)]">
                No suspicious transactions or prediction records match the selected filters.
              </p>
            ) : (
              <div className="space-y-4">
                <FraudAlertsTable
                  predictions={predictions}
                  onSelect={setSelectedPrediction}
                />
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
        )}
      </div>

      <FraudDetailsDrawer
        prediction={selectedPrediction}
        onClose={() => setSelectedPrediction(null)}
      />
    </DashboardLayout>
  );
}
