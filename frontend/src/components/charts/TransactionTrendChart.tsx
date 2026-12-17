import { useState } from 'react';
import {
  Area,
  AreaChart,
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
import type { TrendPoint } from '@/types/analytics';
import { formatCurrency } from '@/utils/formatCurrency';
import { cn } from '@/utils/classNames';

interface TransactionTrendChartProps {
  data: TrendPoint[];
  isLoading: boolean;
  hidden?: boolean;
}

export function TransactionTrendChart({
  data,
  isLoading,
  hidden = false,
}: TransactionTrendChartProps) {
  const [metric, setMetric] = useState<'value' | 'count'>('value');
  const [chartType, setChartType] = useState<'area' | 'line'>('area');

  const hasValues = data.some((d) => d.transactionValue > 0 || d.transactionCount > 0);
  const dataKey = metric === 'value' ? 'transactionValue' : 'transactionCount';
  const metricLabel = metric === 'value' ? 'Transaction Value (INR)' : 'Transaction Count';

  return (
    <Card
      title="Platform Transaction Trends"
      description={metricLabel}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMetric('value')}
              className={cn(
                'rounded-md px-2.5 py-1 font-medium',
                metric === 'value'
                  ? 'bg-[#0F172A] text-white dark:bg-[#059669]'
                  : 'text-[var(--text-secondary)]'
              )}
            >
              Value
            </button>
            <button
              type="button"
              onClick={() => setMetric('count')}
              className={cn(
                'rounded-md px-2.5 py-1 font-medium',
                metric === 'count'
                  ? 'bg-[#0F172A] text-white dark:bg-[#059669]'
                  : 'text-[var(--text-secondary)]'
              )}
            >
              Volume
            </button>
          </div>

          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setChartType('area')}
              className={cn(
                'rounded-md px-2.5 py-1 font-medium',
                chartType === 'area'
                  ? 'bg-[#0F172A] text-white dark:bg-[#059669]'
                  : 'text-[var(--text-secondary)]'
              )}
            >
              Area
            </button>
            <button
              type="button"
              onClick={() => setChartType('line')}
              className={cn(
                'rounded-md px-2.5 py-1 font-medium',
                chartType === 'line'
                  ? 'bg-[#0F172A] text-white dark:bg-[#059669]'
                  : 'text-[var(--text-secondary)]'
              )}
            >
              Line
            </button>
          </div>
        </div>
      }
      className="h-full"
    >
      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : !hasValues ? (
        <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center">
          <p className="text-sm font-medium text-[var(--text-primary)]">No platform volume yet</p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Aggregate transfer trends will appear here once transactions settle.
          </p>
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'area' ? (
              <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="trendValGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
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
                  allowDecimals={metric === 'value'}
                  tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                  tickLine={false}
                  axisLine={false}
                  width={68}
                  tickFormatter={(val: number) =>
                    metric === 'value' ? (hidden ? '••••' : `₹${val}`) : String(val)
                  }
                />
                <Tooltip
                  formatter={(val) => [
                    metric === 'value' ? formatCurrency(Number(val), hidden) : `${val} txns`,
                    metric === 'value' ? 'Value' : 'Count',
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
                  dataKey={dataKey}
                  stroke="#059669"
                  strokeWidth={2}
                  fill="url(#trendValGrad)"
                />
              </AreaChart>
            ) : (
              <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                <XAxis
                  dataKey="periodStart"
                  tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val: string) => val.slice(5)}
                />
                <YAxis
                  allowDecimals={metric === 'value'}
                  tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                  tickLine={false}
                  axisLine={false}
                  width={68}
                  tickFormatter={(val: number) =>
                    metric === 'value' ? (hidden ? '••••' : `₹${val}`) : String(val)
                  }
                />
                <Tooltip
                  formatter={(val) => [
                    metric === 'value' ? formatCurrency(Number(val), hidden) : `${val} txns`,
                    metric === 'value' ? 'Value' : 'Count',
                  ]}
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: '10px',
                    color: 'var(--text-primary)',
                    fontSize: '12px',
                  }}
                />
                <Line type="monotone" dataKey={dataKey} stroke="#059669" strokeWidth={2} dot={false} />
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
