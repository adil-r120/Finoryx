import { Card } from '@/components/ui/Card';

interface ConfusionMatrixProps {
  totalRecords: number;
  trueNegatives: number | null;
  falsePositives: number | null;
  falseNegatives: number | null;
  truePositives: number | null;
  modelVersion: string;
  evaluationSplit: string;
  transactionCategory: string;
}

function formatShare(count: number, total: number): string {
  if (total <= 0) return '0.00%';
  return `${((count / total) * 100).toFixed(2)}%`;
}

export function ConfusionMatrix({
  totalRecords,
  trueNegatives,
  falsePositives,
  falseNegatives,
  truePositives,
  modelVersion,
  evaluationSplit,
  transactionCategory,
}: ConfusionMatrixProps) {
  const hasMatrix =
    trueNegatives !== null &&
    falsePositives !== null &&
    falseNegatives !== null &&
    truePositives !== null;

  const matrixTotal = hasMatrix
    ? trueNegatives + falsePositives + falseNegatives + truePositives
    : 0;

  return (
    <Card
      title="Confusion Matrix (2 × 2)"
      description={`Model v${modelVersion} • ${evaluationSplit} • ${transactionCategory}`}
    >
      {!hasMatrix ? (
        <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            Cell-level confusion matrix unavailable for this selection
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Select v1.1.0 or the ALL category to inspect full TN / FP / FN / TP counts.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto">
            <div className="min-w-[440px]">
              <div className="mb-2 grid grid-cols-[120px_1fr_1fr] gap-2 text-center text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <div className="flex items-end justify-start text-[11px]">Actual \ Predicted</div>
                <div className="rounded-md bg-[var(--bg-elevated)] py-1.5">Predicted Legitimate</div>
                <div className="rounded-md bg-[var(--bg-elevated)] py-1.5">Predicted Fraud</div>
              </div>

              <div className="mb-2 grid grid-cols-[120px_1fr_1fr] gap-2">
                <div className="flex items-center rounded-md bg-[var(--bg-elevated)] px-2.5 text-xs font-semibold text-[var(--text-secondary)]">
                  Actual Legitimate
                </div>

                <div
                  tabIndex={0}
                  title="True Negative: Legitimate transactions correctly classified."
                  className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3.5 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-sky-700 dark:text-sky-300">
                      True Negative (TN)
                    </span>
                    <span className="tabular-nums text-xs font-medium text-sky-700 dark:text-sky-300">
                      {formatShare(trueNegatives, totalRecords)}
                    </span>
                  </div>
                  <p className="tabular-nums mt-1 text-xl font-bold text-[var(--text-primary)]">
                    {trueNegatives.toLocaleString('en-IN')}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    Legitimate transactions correctly classified
                  </p>
                </div>

                <div
                  tabIndex={0}
                  title="False Positive: Legitimate transactions incorrectly flagged."
                  className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                      False Positive (FP)
                    </span>
                    <span className="tabular-nums text-xs font-medium text-amber-700 dark:text-amber-300">
                      {formatShare(falsePositives, totalRecords)}
                    </span>
                  </div>
                  <p className="tabular-nums mt-1 text-xl font-bold text-[var(--text-primary)]">
                    {falsePositives.toLocaleString('en-IN')}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    Legitimate transactions incorrectly flagged
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-[120px_1fr_1fr] gap-2">
                <div className="flex items-center rounded-md bg-[var(--bg-elevated)] px-2.5 text-xs font-semibold text-[var(--text-secondary)]">
                  Actual Fraud
                </div>

                <div
                  tabIndex={0}
                  title="False Negative: Fraudulent transactions missed by the model."
                  className="rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-red-700 dark:text-red-300">
                      False Negative (FN)
                    </span>
                    <span className="tabular-nums text-xs font-medium text-red-700 dark:text-red-300">
                      {formatShare(falseNegatives, totalRecords)}
                    </span>
                  </div>
                  <p className="tabular-nums mt-1 text-xl font-bold text-[var(--text-primary)]">
                    {falseNegatives.toLocaleString('en-IN')}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    Fraudulent transactions missed by the model
                  </p>
                </div>

                <div
                  tabIndex={0}
                  title="True Positive: Fraudulent transactions correctly detected."
                  className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      True Positive (TP)
                    </span>
                    <span className="tabular-nums text-xs font-medium text-emerald-700 dark:text-emerald-300">
                      {formatShare(truePositives, totalRecords)}
                    </span>
                  </div>
                  <p className="tabular-nums mt-1 text-xl font-bold text-[var(--text-primary)]">
                    {truePositives.toLocaleString('en-IN')}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    Fraudulent transactions correctly detected
                  </p>
                </div>
              </div>
            </div>
          </div>

          <p className="tabular-nums text-xs text-[var(--text-secondary)]">
            Verification: TN ({trueNegatives.toLocaleString('en-IN')}) + FP ({falsePositives.toLocaleString('en-IN')}) + FN ({falseNegatives.toLocaleString('en-IN')}) + TP ({truePositives.toLocaleString('en-IN')}) = {matrixTotal.toLocaleString('en-IN')} records
          </p>
        </div>
      )}
    </Card>
  );
}
