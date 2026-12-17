import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import type { FinancialComparisonDto } from '@/types/analytics';
import { formatCurrency } from '@/utils/formatCurrency';
import { formatChangePercentage } from '@/utils/formatPercentage';

interface FinancialComparisonPanelProps {
  comparison: FinancialComparisonDto | undefined;
  isLoading: boolean;
  isError: boolean;
  hidden: boolean;
}

export function FinancialComparisonPanel({
  comparison,
  isLoading,
  isError,
  hidden,
}: FinancialComparisonPanelProps) {
  const pct = comparison?.valueChangePercentage ?? null;
  const maxVal = comparison ? Math.max(comparison.currentValue, comparison.previousValue, 1) : 1;
  const currWidth = comparison ? Math.round((comparison.currentValue / maxVal) * 100) : 0;
  const prevWidth = comparison ? Math.round((comparison.previousValue / maxVal) * 100) : 0;

  return (
    <Card
      title="Period Comparison"
      description={
        comparison
          ? `${comparison.currentStartDate} to ${comparison.currentEndDate} vs ${comparison.previousStartDate} to ${comparison.previousEndDate}`
          : 'Current period vs equivalent previous period'
      }
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : isError || !comparison ? (
        <p className="text-sm text-[var(--text-secondary)]">
          Period comparison data is currently unavailable.
        </p>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                Current Transaction Value
              </p>
              <p className="tabular-nums mt-1 text-2xl font-bold text-[var(--text-primary)]">
                {formatCurrency(comparison.currentValue, hidden)}
              </p>
            </div>

            <div className="flex items-center gap-1.5 rounded-lg bg-[var(--bg-elevated)] px-3 py-1.5 text-sm font-semibold">
              {pct === null ? (
                <Minus className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
              ) : pct >= 0 ? (
                <ArrowUpRight className="h-4 w-4 text-[var(--status-positive)]" aria-hidden="true" />
              ) : (
                <ArrowDownRight className="h-4 w-4 text-[var(--status-danger)]" aria-hidden="true" />
              )}
              <span
                className={
                  pct === null
                    ? 'text-[var(--text-secondary)]'
                    : pct >= 0
                      ? 'text-[var(--status-positive)]'
                      : 'text-[var(--status-danger)]'
                }
              >
                {formatChangePercentage(pct)}
              </span>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
                <span>Current Period ({comparison.currentCount ?? 0} transfers)</span>
                <span className="tabular-nums font-semibold text-[var(--text-primary)]">
                  {formatCurrency(comparison.currentValue, hidden)}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div
                  className="h-full rounded-full bg-[#059669]"
                  style={{ width: `${currWidth}%` }}
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
                <span>Previous Period ({comparison.previousCount ?? 0} transfers)</span>
                <span className="tabular-nums font-semibold text-[var(--text-primary)]">
                  {formatCurrency(comparison.previousValue, hidden)}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div
                  className="h-full rounded-full bg-[#64748B]"
                  style={{ width: `${prevWidth}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
