import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import type { TransactionStatusDto } from '@/types/analytics';

interface TransactionStatusChartProps {
  status: TransactionStatusDto | undefined;
  isLoading: boolean;
}

export function TransactionStatusChart({ status, isLoading }: TransactionStatusChartProps) {
  const rows = status
    ? [
        { name: 'Successful', value: status.successfulTransactions, color: '#16A34A' },
        { name: 'Rejected', value: status.rejectedTransactions, color: '#DC2626' },
        { name: 'Failed', value: status.failedTransactions, color: '#EA580C' },
        { name: 'Pending', value: status.pendingTransactions, color: '#D97706' },
      ].filter((r) => r.value > 0)
    : [];

  return (
    <Card
      title="Status Distribution"
      description={status ? `${status.totalAttempts} total attempts` : 'Attempt outcomes'}
      className="flex h-full flex-col justify-between"
    >
      {isLoading ? (
        <Skeleton className="mx-auto h-48 w-48 rounded-full" />
      ) : rows.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
          <p className="text-sm font-medium text-[var(--text-primary)]">No attempt records</p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Transaction outcome breakdown will appear once attempts are recorded.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={rows}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={46}
                  outerRadius={68}
                  isAnimationActive={false}
                >
                  {rows.map((item) => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Pie>
                <Tooltip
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
          <ul className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3 text-xs">
            {rows.map((r) => (
              <li key={r.name} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: r.color }} />
                  {r.name}
                </span>
                <span className="tabular-nums font-semibold text-[var(--text-primary)]">{r.value}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
