import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import type { TransactionPatternsDto } from '@/types/analytics';
import { formatCurrency } from '@/utils/formatCurrency';
import { formatPercentage } from '@/utils/formatPercentage';

interface TransactionBehaviourChartsProps {
  patterns: TransactionPatternsDto | undefined;
  isLoading: boolean;
  hidden: boolean;
}

const AMOUNT_LABELS: Record<string, string> = {
  SMALL: 'Small (< ₹1,000)',
  MEDIUM: 'Medium (₹1K–₹10K)',
  LARGE: 'Large (₹10K–₹50K)',
  VERY_LARGE: 'Very Large (≥ ₹50K)',
};

const DAY_SHORT: Record<string, string> = {
  MONDAY: 'Mon',
  TUESDAY: 'Tue',
  WEDNESDAY: 'Wed',
  THURSDAY: 'Thu',
  FRIDAY: 'Fri',
  SATURDAY: 'Sat',
  SUNDAY: 'Sun',
};

export function TransactionBehaviourCharts({
  patterns,
  isLoading,
  hidden,
}: TransactionBehaviourChartsProps) {
  const [hourMetric, setHourMetric] = useState<'count' | 'amount'>('count');

  const hourlyData = (patterns?.hourlyDistribution ?? []).map((h) => ({
    ...h,
    hourLabel: `${String(h.hour).padStart(2, '0')}:00`,
    isPeak: patterns?.peakHour === h.hour && h.transactionCount > 0,
  }));

  const dowData = (patterns?.dayOfWeekDistribution ?? []).map((d) => ({
    ...d,
    shortDay: DAY_SHORT[d.dayOfWeek] ?? d.dayOfWeek,
  }));

  const ww = patterns?.weekdayVsWeekend;
  const weekdayWeekendData = ww
    ? [
        {
          name: 'Weekday',
          count: ww.weekdayTransactionCount,
          value: ww.weekdayTransactionValue,
          pct: ww.weekdayValuePercentage,
          color: '#059669',
        },
        {
          name: 'Weekend',
          count: ww.weekendTransactionCount,
          value: ww.weekendTransactionValue,
          pct: ww.weekendValuePercentage,
          color: '#0284C7',
        },
      ]
    : [];

  const amountData = (patterns?.amountDistribution ?? []).map((a) => ({
    ...a,
    label: AMOUNT_LABELS[a.category] ?? a.category,
  }));

  const tooltipStyle = {
    backgroundColor: 'var(--bg-surface)',
    borderColor: 'var(--border-subtle)',
    borderRadius: '10px',
    color: 'var(--text-primary)',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Card
            title="Peak Transaction Hours (IST)"
            description={
              patterns?.peakHour !== null && patterns?.peakHour !== undefined
                ? `Peak activity at ${String(patterns.peakHour).padStart(2, '0')}:00`
                : '24-hour settled transaction distribution'
            }
            actions={
              <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] p-0.5">
                <Button
                  size="sm"
                  variant={hourMetric === 'count' ? 'primary' : 'ghost'}
                  onClick={() => setHourMetric('count')}
                >
                  Count
                </Button>
                <Button
                  size="sm"
                  variant={hourMetric === 'amount' ? 'primary' : 'ghost'}
                  onClick={() => setHourMetric('amount')}
                >
                  Value
                </Button>
              </div>
            }
          >
            {isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hourlyData} margin={{ top: 8, right: 8, left: 4, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                    <XAxis
                      dataKey="hourLabel"
                      interval={2}
                      tick={{ fontSize: 10, fill: 'var(--text-secondary)' }}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                      tickFormatter={(v: number) =>
                        hourMetric === 'amount' ? (hidden ? '••' : `₹${v}`) : String(v)
                      }
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(val, name) => {
                        if (name === 'totalSettledAmount') {
                          return [formatCurrency(Number(val), hidden), 'Settled Value'];
                        }
                        return [String(val), 'Transactions'];
                      }}
                    />
                    <Bar
                      dataKey={hourMetric === 'count' ? 'transactionCount' : 'totalSettledAmount'}
                      radius={[4, 4, 0, 0]}
                    >
                      {hourlyData.map((entry) => (
                        <Cell
                          key={entry.hour}
                          fill={entry.isPeak ? '#059669' : '#64748B'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>

        <div className="lg:col-span-5">
          <Card
            title="Day-of-Week Activity"
            description="Monday through Sunday settled transfers"
            className="h-full"
          >
            {isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dowData} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                    <XAxis dataKey="shortDay" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(val, _name, item) => {
                        const payload = item?.payload as { totalAmount?: number; successRate?: number | null } | undefined;
                        return [
                          `${val} tx (${formatCurrency(payload?.totalAmount ?? 0, hidden)}, Success ${formatPercentage(payload?.successRate)})`,
                          'Activity',
                        ];
                      }}
                    />
                    <Bar dataKey="transactionCount" fill="#0284C7" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Card
            title="Weekday vs Weekend"
            description="Share of settled volume and transaction count"
            className="h-full"
          >
            {isLoading ? (
              <Skeleton className="h-56 w-full" />
            ) : !ww || (ww.weekdayTransactionCount === 0 && ww.weekendTransactionCount === 0) ? (
              <div className="flex h-56 items-center justify-center text-sm text-[var(--text-secondary)]">
                No settled transactions in this reporting window.
              </div>
            ) : (
              <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={weekdayWeekendData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={38}
                        outerRadius={64}
                        paddingAngle={3}
                      >
                        {weekdayWeekendData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(val) => [formatCurrency(Number(val), hidden), 'Settled Value']}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-3 text-xs">
                  {weekdayWeekendData.map((item) => (
                    <div key={item.name} className="rounded-lg border border-[var(--border-subtle)] p-2.5">
                      <div className="flex items-center justify-between font-semibold text-[var(--text-primary)]">
                        <span className="flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                          {item.name}
                        </span>
                        <span className="tabular-nums">{formatPercentage(item.pct)}</span>
                      </div>
                      <p className="tabular-nums mt-1 text-[var(--text-secondary)]">
                        {item.count} tx • {formatCurrency(item.value, hidden)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>

        <div className="lg:col-span-7">
          <Card
            title="Transaction Amount Distribution"
            description="Volume distribution by transfer size tier (independent of risk)"
            className="h-full"
          >
            {isLoading ? (
              <Skeleton className="h-56 w-full" />
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={amountData}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 16, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={135}
                      tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(val, _name, item) => {
                        const payload = item?.payload as { totalAmount?: number; percentageOfTransactions?: number | null } | undefined;
                        return [
                          `${val} tx (${formatPercentage(payload?.percentageOfTransactions)}) • ${formatCurrency(payload?.totalAmount ?? 0, hidden)}`,
                          'Tier',
                        ];
                      }}
                    />
                    <Bar dataKey="transactionCount" fill="#059669" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
