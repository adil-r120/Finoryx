import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import type { CashFlowPoint } from '@/types/analytics';
import { cn } from '@/utils/classNames';

interface ActivityHeatmapProps {
  points: CashFlowPoint[];
  isLoading: boolean;
}

export function ActivityHeatmap({ points, isLoading }: ActivityHeatmapProps) {
  const [selectedDay, setSelectedDay] = useState<CashFlowPoint | null>(null);
  const recent = points.slice(-90);
  const maxCount = Math.max(
    1,
    ...recent.map((p) => p.incomingCount + p.outgoingCount)
  );

  const getIntensityClass = (count: number): string => {
    if (count === 0) return 'bg-[var(--bg-elevated)]';
    const ratio = count / maxCount;
    if (ratio >= 0.75) return 'bg-[#047857] dark:bg-[#10B981]';
    if (ratio >= 0.4) return 'bg-[#059669] dark:bg-[#34D399]';
    return 'bg-[#6EE7B7] dark:bg-[#065F46]';
  };

  return (
    <Card
      title="Daily Activity Heatmap"
      description="Transaction count intensity across the selected period"
    >
      {isLoading ? (
        <Skeleton className="h-24 w-full" />
      ) : recent.length === 0 ? (
        <p className="text-sm text-[var(--text-secondary)]">
          No daily activity records available for this period.
        </p>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5" role="grid" aria-label="Daily transaction activity">
            {recent.map((pt) => {
              const total = pt.incomingCount + pt.outgoingCount;
              return (
                <button
                  key={pt.periodStart}
                  type="button"
                  onClick={() => setSelectedDay(pt)}
                  title={`${pt.periodStart}: ${total} transaction(s)`}
                  aria-label={`${pt.periodStart}: ${total} transactions`}
                  className={cn(
                    'h-4 w-4 rounded-[3px] transition-transform hover:scale-110',
                    getIntensityClass(total)
                  )}
                />
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
            <span>
              {selectedDay
                ? `${selectedDay.periodStart}: ${selectedDay.incomingCount} incoming, ${selectedDay.outgoingCount} outgoing`
                : 'Select a day cell to inspect daily counts.'}
            </span>
            <div className="flex items-center gap-1.5">
              <span>Less</span>
              <span className="h-3 w-3 rounded-[2px] bg-[var(--bg-elevated)]" />
              <span className="h-3 w-3 rounded-[2px] bg-[#6EE7B7] dark:bg-[#065F46]" />
              <span className="h-3 w-3 rounded-[2px] bg-[#059669] dark:bg-[#34D399]" />
              <span className="h-3 w-3 rounded-[2px] bg-[#047857] dark:bg-[#10B981]" />
              <span>More</span>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
