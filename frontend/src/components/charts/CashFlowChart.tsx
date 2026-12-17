import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import type { CashFlowPoint } from '@/types/analytics';
import { formatCurrency } from '@/utils/formatCurrency';

interface CashFlowChartProps {
  points: CashFlowPoint[];
  periodLabel: string;
  isLoading: boolean;
  isError: boolean;
  hidden: boolean;
  onRetry: () => void;
}

export function CashFlowChart({
  points,
  periodLabel,
  isLoading,
  isError,
  hidden,
  onRetry,
}: CashFlowChartProps) {
  const hasActivity = points.some((p) => p.incomingAmount > 0 || p.outgoingAmount > 0);

  return (
    <Card
      title="Cash Flow"
      description={`Incoming vs outgoing transfers (${periodLabel})`}
      className="h-full"
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-64 w-full" />
        </div>
      ) : isError ? (
        <Alert variant="danger" title="Unable to load cash-flow chart">
          <div className="mt-2">
            <Button size="sm" variant="outline" onClick={onRetry}>
              Retry
            </Button>
          </div>
        </Alert>
      ) : !hasActivity ? (
        <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            No cash-flow data for this period
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Settled incoming and outgoing transfers will plot here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
              Incoming
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
              Outgoing
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="cashIncoming" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="cashOutgoing" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.24} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                <XAxis
                  dataKey="periodStart"
                  tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val: string) => val.slice(5)}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                  tickLine={false}
                  axisLine={false}
                  width={68}
                  tickFormatter={(val: number) => (hidden ? '••••' : `₹${val}`)}
                />
                <Tooltip
                  formatter={(value, name) => [
                    formatCurrency(Number(value), hidden),
                    name === 'incomingAmount' ? 'Incoming' : 'Outgoing',
                  ]}
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: '10px',
                    color: 'var(--text-primary)',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="incomingAmount"
                  stroke="#059669"
                  strokeWidth={2}
                  fill="url(#cashIncoming)"
                />
                <Area
                  type="monotone"
                  dataKey="outgoingAmount"
                  stroke="#2563EB"
                  strokeWidth={2}
                  fill="url(#cashOutgoing)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </Card>
  );
}
