import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import type { SegmentSummaryDto } from '@/types/analytics';
import { formatSegmentLabel } from '@/utils/formatRiskScore';

const SEGMENT_COLORS: Record<string, string> = {
  HIGH_ACTIVITY: '#059669',
  MODERATE_ACTIVITY: '#2563EB',
  LOW_ACTIVITY: '#D97706',
  INACTIVE: '#64748B',
  INSUFFICIENT_DATA: '#94A3B8',
};

interface CustomerSegmentChartProps {
  segments: SegmentSummaryDto[];
  isLoading: boolean;
}

export function CustomerSegmentChart({ segments, isLoading }: CustomerSegmentChartProps) {
  const nonZero = segments.filter((s) => s.customerCount > 0);

  return (
    <Card
      title="Segment Distribution"
      description="Share of accounts by transaction activity"
      className="h-full"
    >
      {isLoading ? (
        <Skeleton className="mx-auto h-52 w-52 rounded-full" />
      ) : nonZero.length === 0 ? (
        <div className="flex h-52 items-center justify-center text-sm text-[var(--text-secondary)]">
          No customer segmentation data available.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={nonZero}
                  dataKey="customerCount"
                  nameKey="segment"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={72}
                  paddingAngle={2}
                  isAnimationActive={false}
                >
                  {nonZero.map((s) => (
                    <Cell key={s.segment} fill={SEGMENT_COLORS[s.segment] ?? '#64748B'} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [`${value} accounts`, formatSegmentLabel(String(name))]}
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: '10px',
                    color: 'var(--text-primary)',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <ul className="space-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
            {segments.map((s) => (
              <li key={s.segment} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: SEGMENT_COLORS[s.segment] ?? '#64748B' }}
                  />
                  {formatSegmentLabel(s.segment)}
                </span>
                <span className="tabular-nums font-semibold text-[var(--text-primary)]">
                  {s.customerCount} ({s.customerPercentage.toFixed(1)}%)
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
