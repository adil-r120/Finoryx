import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, AlertTriangle, CheckCircle2, Cpu, RefreshCw, ShieldCheck, Target } from 'lucide-react';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { FinancialSummaryCard } from '@/components/dashboard/FinancialSummaryCard';
import { ConfusionMatrix } from '@/components/fraud/ConfusionMatrix';
import { ReportDownloadMenu } from '@/components/common/ReportDownloadMenu';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { Skeleton } from '@/components/ui/Skeleton';
import { useModelPerformance } from '@/hooks/useFinancialOverview';
import { downloadCsvFile } from '@/utils/exportCsv';
import { downloadModelPerformanceReportPdf } from '@/utils/exportPdf';
import type { ModelMetricEntryDto } from '@/types/analytics';

function fmtPct(val: number | null | undefined): string {
  if (val === null || val === undefined) return 'N/A';
  return `${(val * 100).toFixed(2)}%`;
}

function fmtScore(val: number | null | undefined): string {
  if (val === null || val === undefined) return 'N/A';
  return val.toFixed(4);
}

export function ModelPerformancePage() {
  const query = useModelPerformance();
  const [selectedVersion, setSelectedVersion] = useState('1.1.0');
  const [selectedSplit, setSelectedSplit] = useState('TEST');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  const evaluations = useMemo(() => query.data?.evaluations ?? [], [query.data]);

  const currentEntry: ModelMetricEntryDto | undefined = useMemo(
    () =>
      evaluations.find(
        (e) =>
          e.modelVersion === selectedVersion &&
          e.evaluationSplit === selectedSplit &&
          e.transactionCategory === selectedCategory
      ),
    [evaluations, selectedVersion, selectedSplit, selectedCategory]
  );

  const baselineComp = useMemo(
    () =>
      evaluations.find(
        (e) =>
          e.modelVersion === '1.0.0' &&
          e.evaluationSplit === selectedSplit &&
          e.transactionCategory === selectedCategory
      ),
    [evaluations, selectedSplit, selectedCategory]
  );

  const candidateComp = useMemo(
    () =>
      evaluations.find(
        (e) =>
          e.modelVersion === '1.1.0' &&
          e.evaluationSplit === selectedSplit &&
          e.transactionCategory === selectedCategory
      ),
    [evaluations, selectedSplit, selectedCategory]
  );

  const hasPairComparison = Boolean(baselineComp && candidateComp);

  const rateComparisonData = useMemo(() => {
    if (!baselineComp || !candidateComp) return [];
    return [
      {
        metric: 'Precision (%)',
        v100: Number(((baselineComp.precision ?? 0) * 100).toFixed(2)),
        v110: Number(((candidateComp.precision ?? 0) * 100).toFixed(2)),
      },
      {
        metric: 'Recall (%)',
        v100: Number(((baselineComp.recall ?? 0) * 100).toFixed(2)),
        v110: Number(((candidateComp.recall ?? 0) * 100).toFixed(2)),
      },
      {
        metric: 'F1-Score (×100)',
        v100: Number(((baselineComp.f1Score ?? 0) * 100).toFixed(2)),
        v110: Number(((candidateComp.f1Score ?? 0) * 100).toFixed(2)),
      },
      {
        metric: 'Avg Precision (×100)',
        v100: Number(((baselineComp.averagePrecision ?? 0) * 100).toFixed(2)),
        v110: Number(((candidateComp.averagePrecision ?? 0) * 100).toFixed(2)),
      },
    ];
  }, [baselineComp, candidateComp]);

  const countComparisonData = useMemo(() => {
    if (
      !baselineComp ||
      !candidateComp ||
      baselineComp.falsePositives === null ||
      candidateComp.falsePositives === null
    ) {
      return [];
    }
    return [
      {
        metric: 'False Positives',
        v100: baselineComp.falsePositives ?? 0,
        v110: candidateComp.falsePositives ?? 0,
      },
      {
        metric: 'False Negatives',
        v100: baselineComp.falseNegatives ?? 0,
        v110: candidateComp.falseNegatives ?? 0,
      },
      {
        metric: 'True Positives',
        v100: baselineComp.truePositives ?? 0,
        v110: candidateComp.truePositives ?? 0,
      },
    ];
  }, [baselineComp, candidateComp]);

  const isComboAvailable = (v: string, s: string, c: string) =>
    evaluations.some(
      (e) => e.modelVersion === v && e.evaluationSplit === s && e.transactionCategory === c
    );

  const fpReductionPct =
    baselineComp?.falsePositives && candidateComp?.falsePositives !== null && candidateComp?.falsePositives !== undefined
      ? (((baselineComp.falsePositives - candidateComp.falsePositives) / baselineComp.falsePositives) * 100).toFixed(1)
      : null;

  const precisionGainPts =
    baselineComp?.precision !== null &&
    baselineComp?.precision !== undefined &&
    candidateComp?.precision !== null &&
    candidateComp?.precision !== undefined
      ? ((candidateComp.precision - baselineComp.precision) * 100).toFixed(2)
      : null;

  const recallChangePts =
    baselineComp?.recall !== null &&
    baselineComp?.recall !== undefined &&
    candidateComp?.recall !== null &&
    candidateComp?.recall !== undefined
      ? ((candidateComp.recall - baselineComp.recall) * 100).toFixed(2)
      : null;

  const detectedChange =
    baselineComp?.truePositives !== null &&
    baselineComp?.truePositives !== undefined &&
    candidateComp?.truePositives !== null &&
    candidateComp?.truePositives !== undefined
      ? candidateComp.truePositives - baselineComp.truePositives
      : null;

  const tooltipStyle = {
    backgroundColor: 'var(--bg-surface)',
    borderColor: 'var(--border-subtle)',
    borderRadius: '10px',
    color: 'var(--text-primary)',
    fontSize: '12px',
  };

  return (
    <DashboardLayout title="Model Performance" breadcrumb="ML Risk Intelligence">
      <DashboardHeader
        greeting="ML Fraud Model Performance"
        subtitle="Offline PaySim benchmark evaluation & version comparison (RandomForestClassifier)"
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="info">Offline Evaluation</Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void query.refetch()}
              isLoading={query.isFetching}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Refresh
            </Button>
            <ReportDownloadMenu
              label="Download Report"
              disabled={!currentEntry || !query.data}
              onDownloadCsv={() => {
                if (!currentEntry) return;
                downloadCsvFile(
                  `MidasCore_Model_Performance_v${currentEntry.modelVersion}_${currentEntry.evaluationSplit}_${currentEntry.transactionCategory}.csv`,
                  [
                    'Model Version',
                    'Algorithm',
                    'Dataset',
                    'Split',
                    'Category',
                    'Threshold',
                    'Total Records',
                    'Actual Fraud',
                    'True Positives',
                    'True Negatives',
                    'False Positives',
                    'False Negatives',
                    'Precision',
                    'Recall',
                    'F1-Score',
                    'ROC-AUC',
                    'Average Precision',
                  ],
                  evaluations.map((e) => [
                    e.modelVersion,
                    e.algorithm,
                    e.datasetName,
                    e.evaluationSplit,
                    e.transactionCategory,
                    e.decisionThreshold.toFixed(2),
                    e.totalEvaluationRecords,
                    e.actualFraudCount,
                    e.truePositives ?? '',
                    e.trueNegatives ?? '',
                    e.falsePositives ?? '',
                    e.falseNegatives ?? '',
                    e.precision !== null ? e.precision.toFixed(4) : '',
                    e.recall !== null ? e.recall.toFixed(4) : '',
                    e.f1Score !== null ? e.f1Score.toFixed(4) : '',
                    e.rocAuc !== null ? e.rocAuc.toFixed(4) : '',
                    e.averagePrecision !== null ? e.averagePrecision.toFixed(4) : '',
                  ])
                );
              }}
              onDownloadPdf={async () => {
                if (!currentEntry || !query.data) return;
                await downloadModelPerformanceReportPdf(
                  currentEntry,
                  query.data,
                  baselineComp,
                  candidateComp
                );
              }}
            />
          </div>
        }
      />

      <div className="space-y-6">
        <Alert variant="info" title="Offline PaySim Evaluation Notice">
          These metrics are offline benchmark results evaluated on synthetic PaySim financial data and
          are strictly separate from live operational MidasCore transactions. Operational date filters
          do not apply to offline model evaluations.
        </Alert>

        <div className="flex flex-wrap items-end gap-4 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
          <div className="flex flex-col gap-1">
            <label htmlFor="ml-version" className="text-xs font-medium text-[var(--text-secondary)]">
              Model Version
            </label>
            <select
              id="ml-version"
              value={selectedVersion}
              onChange={(e) => setSelectedVersion(e.target.value)}
              className="h-10 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
            >
              <option value="1.1.0">Random Forest v1.1.0 (Threshold 0.95)</option>
              <option value="1.0.0">Random Forest v1.0.0 (Threshold 0.80)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="ml-split" className="text-xs font-medium text-[var(--text-secondary)]">
              Evaluation Split
            </label>
            <select
              id="ml-split"
              value={selectedSplit}
              onChange={(e) => setSelectedSplit(e.target.value)}
              className="h-10 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
            >
              <option value="TEST">Test Split</option>
              <option value="VALIDATION">Validation Split</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="ml-category" className="text-xs font-medium text-[var(--text-secondary)]">
              Transaction Category
            </label>
            <select
              id="ml-category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="h-10 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
            >
              <option value="ALL">All Transactions</option>
              <option value="TRANSFER" disabled={evaluations.length > 0 && !isComboAvailable(selectedVersion, selectedSplit, 'TRANSFER')}>
                TRANSFER {!isComboAvailable(selectedVersion, selectedSplit, 'TRANSFER') && evaluations.length > 0 ? '(Unavailable)' : ''}
              </option>
              <option value="CASH_OUT" disabled={evaluations.length > 0 && !isComboAvailable(selectedVersion, selectedSplit, 'CASH_OUT')}>
                CASH_OUT {!isComboAvailable(selectedVersion, selectedSplit, 'CASH_OUT') && evaluations.length > 0 ? '(Unavailable)' : ''}
              </option>
            </select>
          </div>

          {currentEntry && (
            <div className="ml-auto flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
              <span>Dataset: <strong className="text-[var(--text-primary)]">{currentEntry.datasetName}</strong></span>
              <span>•</span>
              <span className="tabular-nums">Records: <strong className="text-[var(--text-primary)]">{currentEntry.totalEvaluationRecords.toLocaleString('en-IN')}</strong></span>
              <span>•</span>
              <span className="tabular-nums">Actual Fraud: <strong className="text-[var(--text-primary)]">{currentEntry.actualFraudCount.toLocaleString('en-IN')}</strong></span>
              <span>•</span>
              <span className="tabular-nums">Threshold: <strong className="text-[var(--text-primary)]">{currentEntry.decisionThreshold.toFixed(2)}</strong></span>
            </div>
          )}
        </div>

        {query.isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-28 w-full" />
            ))}
          </div>
        ) : query.isError || query.data?.available === false ? (
          <Alert variant="danger" title="Model evaluation metrics unavailable">
            {query.data?.message ?? 'Unable to load verified offline ML evaluation metrics.'}
          </Alert>
        ) : !currentEntry ? (
          <Alert variant="warning" title="Evaluation combination unavailable">
            No verified evaluation record exists for v{selectedVersion} • {selectedSplit} • {selectedCategory}.
          </Alert>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FinancialSummaryCard
                label="Precision"
                value={fmtPct(currentEntry.precision)}
                subtitle="Of flagged transactions, share actually fraudulent"
                icon={<Target className="h-4 w-4" />}
                accentClass="bg-[var(--status-positive-soft)] text-[var(--status-positive)]"
              />
              <FinancialSummaryCard
                label="Recall"
                value={fmtPct(currentEntry.recall)}
                subtitle="Of all actual fraud cases, share detected"
                icon={<AlertTriangle className="h-4 w-4" />}
                accentClass="bg-[var(--status-info-soft)] text-[var(--status-info)]"
              />
              <FinancialSummaryCard
                label="F1-Score"
                value={fmtScore(currentEntry.f1Score)}
                subtitle="Harmonic mean of precision and recall"
                icon={<Activity className="h-4 w-4" />}
              />
              <FinancialSummaryCard
                label="Average Precision (PR-AUC)"
                value={fmtScore(currentEntry.averagePrecision)}
                subtitle="Precision-recall summary across thresholds"
                icon={<ShieldCheck className="h-4 w-4" />}
              />
              <FinancialSummaryCard
                label="ROC-AUC"
                value={fmtScore(currentEntry.rocAuc)}
                subtitle="Ranking separation across thresholds"
                icon={<Cpu className="h-4 w-4" />}
              />
              <FinancialSummaryCard
                label="Accuracy"
                value={fmtPct(currentEntry.accuracy)}
                subtitle="Secondary metric (dataset is highly imbalanced)"
                icon={<CheckCircle2 className="h-4 w-4" />}
              />
            </div>

            <ConfusionMatrix
              totalRecords={currentEntry.totalEvaluationRecords}
              trueNegatives={currentEntry.trueNegatives}
              falsePositives={currentEntry.falsePositives}
              falseNegatives={currentEntry.falseNegatives}
              truePositives={currentEntry.truePositives}
              modelVersion={currentEntry.modelVersion}
              evaluationSplit={currentEntry.evaluationSplit}
              transactionCategory={currentEntry.transactionCategory}
            />

            {hasPairComparison && baselineComp && candidateComp && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-6">
                    <Card
                      title="v1.0.0 vs v1.1.0 — Rate & Score Metrics"
                      description={`${selectedSplit} split • ${selectedCategory} category`}
                    >
                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={rateComparisonData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                            <XAxis dataKey="metric" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                            <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                            <Tooltip contentStyle={tooltipStyle} />
                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                            <Bar dataKey="v100" name="v1.0.0 (0.80)" fill="#64748B" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="v110" name="v1.1.0 (0.95)" fill="#059669" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </Card>
                  </div>

                  <div className="lg:col-span-6">
                    <Card
                      title="v1.0.0 vs v1.1.0 — Alert & Error Counts"
                      description="Raw transaction counts (separate scale from percentages)"
                    >
                      {countComparisonData.length === 0 ? (
                        <div className="flex h-64 items-center justify-center text-sm text-[var(--text-secondary)]">
                          Full confusion counts are not available for both versions in this category.
                        </div>
                      ) : (
                        <div className="h-64 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={countComparisonData} margin={{ top: 8, right: 12, left: 8, bottom: 4 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                              <XAxis dataKey="metric" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                              <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                              <Tooltip contentStyle={tooltipStyle} />
                              <Legend wrapperStyle={{ fontSize: '12px' }} />
                              <Bar dataKey="v100" name="v1.0.0 (0.80)" fill="#64748B" radius={[4, 4, 0, 0]} />
                              <Bar dataKey="v110" name="v1.1.0 (0.95)" fill="#0284C7" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      )}
                    </Card>
                  </div>
                </div>

                <Card
                  title="Model Comparison & Trade-Off Summary"
                  description="Differences reflect both decision threshold (0.80 → 0.95) and hyperparameter tuning"
                >
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-[var(--border-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                          <th className="pb-2.5 pr-4">Metric</th>
                          <th className="pb-2.5 pr-4 text-right">v1.0.0</th>
                          <th className="pb-2.5 text-right">v1.1.0</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
                        <tr>
                          <td className="py-2 pr-4 font-medium">Decision Threshold</td>
                          <td className="py-2 pr-4 text-right">{baselineComp.decisionThreshold.toFixed(2)}</td>
                          <td className="py-2 text-right">{candidateComp.decisionThreshold.toFixed(2)}</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4 font-medium">Precision</td>
                          <td className="py-2 pr-4 text-right">{fmtPct(baselineComp.precision)}</td>
                          <td className="py-2 text-right font-semibold text-[var(--status-positive)]">{fmtPct(candidateComp.precision)}</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4 font-medium">Recall</td>
                          <td className="py-2 pr-4 text-right">{fmtPct(baselineComp.recall)}</td>
                          <td className="py-2 text-right font-semibold text-[var(--status-warning)]">{fmtPct(candidateComp.recall)}</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4 font-medium">F1-Score</td>
                          <td className="py-2 pr-4 text-right">{fmtScore(baselineComp.f1Score)}</td>
                          <td className="py-2 text-right font-semibold text-[var(--status-positive)]">{fmtScore(candidateComp.f1Score)}</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4 font-medium">Average Precision</td>
                          <td className="py-2 pr-4 text-right">{fmtScore(baselineComp.averagePrecision)}</td>
                          <td className="py-2 text-right">{fmtScore(candidateComp.averagePrecision)}</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4 font-medium">False Positives</td>
                          <td className="py-2 pr-4 text-right">{baselineComp.falsePositives?.toLocaleString('en-IN') ?? 'N/A'}</td>
                          <td className="py-2 text-right">{candidateComp.falsePositives?.toLocaleString('en-IN') ?? 'N/A'}</td>
                        </tr>
                        <tr>
                          <td className="py-2 pr-4 font-medium">False Negatives</td>
                          <td className="py-2 pr-4 text-right">{baselineComp.falseNegatives?.toLocaleString('en-IN') ?? 'N/A'}</td>
                          <td className="py-2 text-right">{candidateComp.falseNegatives?.toLocaleString('en-IN') ?? 'N/A'}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5 text-xs text-[var(--text-secondary)]">
                    <p className="font-semibold text-[var(--text-primary)]">Observed Trade-Off ({selectedSplit} • {selectedCategory})</p>
                    <p className="mt-1">
                      {precisionGainPts !== null && `Precision changed by ${Number(precisionGainPts) >= 0 ? '+' : ''}${precisionGainPts} percentage points. `}
                      {recallChangePts !== null && `Recall changed by ${Number(recallChangePts) >= 0 ? '+' : ''}${recallChangePts} percentage points. `}
                      {fpReductionPct !== null && `False positives reduced by ${fpReductionPct}%. `}
                      {detectedChange !== null && `${Math.abs(detectedChange).toLocaleString('en-IN')} ${detectedChange < 0 ? 'fewer' : 'more'} fraudulent transactions detected.`}
                    </p>
                  </div>
                </Card>
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
