import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import type { RiskBucketDto } from '@/types/analytics';
import { formatRiskLevelLabel } from '@/utils/formatRiskScore';

const RISK_COLORS: Record<string, string> = {
  LOW: '#16A34A',
  MEDIUM: '#D97706',
  HIGH: '#DC2626',
  UNAVAILABLE: '#64748B',
};

interface RiskDistributionChartProps {
  distribution: RiskBucketDto[];
  isLoading: boolean;
}

export function RiskDistributionChart({ distribution, isLoading }: RiskDistributionChartProps) {
  const hasAny = distribution.some((d) => d.count > 0);
  const formatted = distribution.map((d) => ({
    ...d,
    label: formatRiskLevelLabel(d.riskLevel),
  }));

  return (
    <Card
      title="Risk Level Distribution"
      description="ML monitoring classification breakdown (includes unavailable predictions)"
      className="h-full"
    >
      {isLoading ? (
        <Skeleton className="h-56 w-full" />
      ) : !hasAny ? (
        <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            No risk predictions in this period
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Completed and unavailable ML prediction counts will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={formatted} layout="vertical" margin={{ top: 4, right: 16, left: 10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={90}
                  tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                />
                <Tooltip
                  formatter={(value) => [`${value} predictions`, 'Count']}
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: '10px',
                    color: 'var(--text-primary)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                  {formatted.map((entry) => (
                    <Cell
                      key={entry.riskLevel}
                      fill={RISK_COLORS[entry.riskLevel.toUpperCase()] ?? '#64748B'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <ul className="grid grid-cols-2 gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs sm:grid-cols-4">
            {formatted.map((item) => (
              <li key={item.riskLevel} className="rounded-lg bg-[var(--bg-elevated)]/60 p-2">
                <p className="text-[var(--text-secondary)]">{item.label}</p>
                <p className="tabular-nums mt-0.5 font-bold text-[var(--text-primary)]">
                  {item.count} ({item.percentage !== null ? `${item.percentage.toFixed(1)}%` : 'N/A'})
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
