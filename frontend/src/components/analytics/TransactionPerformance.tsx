import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { TransactionStatusChart } from '@/components/charts/TransactionStatusChart';
import type { RejectionCategoryDto, TransactionStatusDto } from '@/types/analytics';
import { formatPercentage } from '@/utils/formatPercentage';

interface TransactionPerformanceProps {
  status: TransactionStatusDto | undefined;
  reasons: RejectionCategoryDto[];
  isLoading: boolean;
}

export function TransactionPerformance({
  status,
  reasons,
  isLoading,
}: TransactionPerformanceProps) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <TransactionStatusChart status={status} isLoading={isLoading} />
      </div>

      <div className="lg:col-span-8">
        <Card
          title="Rejection Reasons"
          description={
            status
              ? `Success ${formatPercentage(status.successPercentage)} • Rejection ${formatPercentage(status.rejectionPercentage)}`
              : 'Breakdown of rejected transfer attempts'
          }
          className="h-full"
        >
          {isLoading ? (
            <Skeleton className="h-56 w-full" />
          ) : reasons.length === 0 ? (
            <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                No rejected transactions in this period
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Rejection categories will appear here if any attempts are declined.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={reasons}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 16, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                    <YAxis
                      type="category"
                      dataKey="category"
                      width={130}
                      tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        borderRadius: '10px',
                        color: 'var(--text-primary)',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" fill="#DC2626" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="overflow-x-auto border-t border-[var(--border-subtle)] pt-3">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-[var(--text-secondary)]">
                      <th className="pb-2">Category</th>
                      <th className="pb-2 text-right">Count</th>
                      <th className="pb-2 text-right">Share</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {reasons.map((r) => (
                      <tr key={r.category}>
                        <td className="py-1.5 font-medium text-[var(--text-primary)]">{r.category}</td>
                        <td className="tabular-nums py-1.5 text-right">{r.count}</td>
                        <td className="tabular-nums py-1.5 text-right text-[var(--text-secondary)]">
                          {formatPercentage(r.percentage)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
