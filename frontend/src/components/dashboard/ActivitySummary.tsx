import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatCurrency } from '@/utils/formatCurrency';

interface ActivitySummaryProps {
  totalIncoming: number;
  totalOutgoing: number;
  totalIncentives: number;
  transactionCount: number;
  isLoading: boolean;
  hidden: boolean;
}

export function ActivitySummary({
  totalIncoming,
  totalOutgoing,
  totalIncentives,
  transactionCount,
  isLoading,
  hidden,
}: ActivitySummaryProps) {
  const totalVolume = totalIncoming + totalOutgoing;
  const hasVolume = totalVolume > 0;

  const chartData = [
    { name: 'Incoming', value: totalIncoming, color: '#059669' },
    { name: 'Outgoing', value: totalOutgoing, color: '#2563EB' },
  ].filter((d) => d.value > 0);

  const incomingPct = hasVolume ? ((totalIncoming / totalVolume) * 100).toFixed(1) : '0.0';
  const outgoingPct = hasVolume ? ((totalOutgoing / totalVolume) * 100).toFixed(1) : '0.0';

  return (
    <Card
      title="Activity Breakdown"
      description={`${transactionCount} settled transaction${transactionCount === 1 ? '' : 's'}`}
      className="flex h-full flex-col justify-between"
    >
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="mx-auto h-36 w-36 rounded-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : !hasVolume ? (
        <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
          <p className="text-sm font-medium text-[var(--text-primary)]">No transfer activity yet</p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Incoming and outgoing distribution will appear once transfers settle.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={70}
                  paddingAngle={3}
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => formatCurrency(Number(value), hidden)}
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

          <dl className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <dt className="flex items-center gap-2 text-[var(--text-secondary)]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
                <span>Incoming ({incomingPct}%)</span>
              </dt>
              <dd className="tabular-nums font-semibold text-[var(--text-primary)]">
                {formatCurrency(totalIncoming, hidden)}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-2">
              <dt className="flex items-center gap-2 text-[var(--text-secondary)]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
                <span>Outgoing ({outgoingPct}%)</span>
              </dt>
              <dd className="tabular-nums font-semibold text-[var(--text-primary)]">
                {formatCurrency(totalOutgoing, hidden)}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1 text-xs">
              <dt className="text-[var(--text-secondary)]">Incentives Earned</dt>
              <dd className="tabular-nums font-semibold text-[var(--accent-emerald)]">
                {formatCurrency(totalIncentives, hidden)}
              </dd>
            </div>
          </dl>
        </div>
      )}
    </Card>
  );
}
