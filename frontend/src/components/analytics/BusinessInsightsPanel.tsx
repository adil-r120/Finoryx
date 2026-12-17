import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight, Info, Lightbulb, TrendingUp } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import type { BusinessInsightDto } from '@/types/analytics';

interface BusinessInsightsPanelProps {
  insights: BusinessInsightDto[];
  isLoading: boolean;
  isError: boolean;
  hidden: boolean;
}

const CATEGORY_LINKS: Record<string, { to: string; label: string }> = {
  VOLUME: { to: '/analytics', label: 'Analytics' },
  RELIABILITY: { to: '/analytics', label: 'Reliability' },
  TIMING: { to: '/analytics', label: 'Patterns' },
  FAILURES: { to: '/analytics', label: 'Failures' },
  AMOUNT_DISTRIBUTION: { to: '/analytics', label: 'Distribution' },
  CUSTOMERS: { to: '/segments', label: 'Segments' },
};

function maskNumbersInText(text: string, hidden: boolean): string {
  if (!hidden) return text;
  return text.replace(/₹[\d,.]+|\b\d{1,3}(?:,\d{2,3})*(?:\.\d{2})\b/g, '••••');
}

export function BusinessInsightsPanel({
  insights,
  isLoading,
  isError,
  hidden,
}: BusinessInsightsPanelProps) {
  return (
    <Card
      title="Business Insights"
      description="Rule-based automated findings from backend metrics (separate from Finoryx AI)"
    >
      {isLoading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : isError ? (
        <p className="text-sm text-[var(--text-secondary)]">
          Automated business insights are currently unavailable.
        </p>
      ) : insights.length === 0 ? (
        <p className="text-sm text-[var(--text-secondary)]">
          No automated insights available for the selected reporting period.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {insights.slice(0, 5).map((item, idx) => {
            const nav = CATEGORY_LINKS[item.category];
            const trendVariant =
              item.trend === 'INCREASE'
                ? 'success'
                : item.trend === 'DECREASE'
                  ? 'warning'
                  : 'neutral';

            return (
              <div
                key={`${item.category}-${idx}`}
                className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                      {item.trend === 'INCREASE' ? (
                        <ArrowUpRight className="h-3.5 w-3.5 text-[var(--status-positive)]" aria-hidden="true" />
                      ) : item.trend === 'DECREASE' ? (
                        <ArrowDownRight className="h-3.5 w-3.5 text-[var(--status-warning)]" aria-hidden="true" />
                      ) : item.trend === 'INSUFFICIENT_DATA' ? (
                        <Info className="h-3.5 w-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
                      ) : (
                        <Lightbulb className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                      )}
                      {item.title}
                    </span>
                    <Badge variant={trendVariant}>{item.trend}</Badge>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {maskNumbersInText(item.description, hidden)}
                  </p>
                </div>
                {nav && (
                  <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-[11px] text-[var(--text-secondary)]">
                    <span>{item.reportingPeriod}</span>
                    <Link
                      to={nav.to}
                      className="inline-flex items-center gap-1 font-medium text-[#059669] hover:underline"
                    >
                      <TrendingUp className="h-3 w-3" aria-hidden="true" />
                      {nav.label}
                    </Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
