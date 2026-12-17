import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import type { FraudTrendPointDto } from '@/types/analytics';

interface FraudTrendChartProps {
  trends: FraudTrendPointDto[];
  isLoading: boolean;
}

export function FraudTrendChart({ trends, isLoading }: FraudTrendChartProps) {
  const hasAny = trends.some((t) => t.totalPredictions > 0);

  return (
    <Card
      title="ML Fraud Monitoring Trends"
      description="Suspicious, high-risk, and unavailable prediction counts over time"
      className="h-full"
    >
      {isLoading ? (
        <Skeleton className="h-56 w-full" />
      ) : !hasAny ? (
        <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            No fraud monitoring trends for this period
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Prediction trend series will populate as transactions are evaluated.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" />
              Suspicious
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
              High Risk
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#64748B]" />
              Unavailable
            </span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trends} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                <XAxis
                  dataKey="periodStart"
                  tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                  tickFormatter={(val: string) => val.slice(5)}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} width={36} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: '10px',
                    color: 'var(--text-primary)',
                    fontSize: '12px',
                  }}
                />
                <Line type="monotone" dataKey="suspiciousPredictions" name="Suspicious" stroke="#D97706" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="highRiskPredictions" name="High Risk" stroke="#DC2626" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="unavailableCount" name="Unavailable" stroke="#64748B" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </Card>
  );
}
