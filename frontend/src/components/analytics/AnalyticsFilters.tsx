import { Download, RefreshCw, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { AnalyticsPreset } from '@/utils/formatReportingPeriod';

interface AnalyticsFiltersProps {
  preset: AnalyticsPreset;
  customStart: string;
  customEnd: string;
  interval?: 'DAILY' | 'WEEKLY' | 'MONTHLY';
  onPresetChange: (preset: AnalyticsPreset) => void;
  onCustomDatesChange: (start: string, end: string) => void;
  onIntervalChange?: (interval: 'DAILY' | 'WEEKLY' | 'MONTHLY') => void;
  onReset: () => void;
  onRefresh: () => void;
  onExport?: () => void;
  isRefreshing?: boolean;
  exportDisabled?: boolean;
  privacyHidden?: boolean;
}

const PRESETS: Array<{ value: AnalyticsPreset; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: 'this_month', label: 'This month' },
  { value: 'last_month', label: 'Previous month' },
  { value: '3m', label: 'Last 90 days' },
  { value: 'custom', label: 'Custom' },
];

export function AnalyticsFilters({
  preset,
  customStart,
  customEnd,
  interval,
  onPresetChange,
  onCustomDatesChange,
  onIntervalChange,
  onReset,
  onRefresh,
  onExport,
  isRefreshing = false,
  exportDisabled = false,
  privacyHidden = false,
}: AnalyticsFiltersProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="analytics-period" className="text-xs font-medium text-[var(--text-secondary)]">
            Reporting Period (Asia/Kolkata)
          </label>
          <select
            id="analytics-period"
            value={preset}
            onChange={(e) => onPresetChange(e.target.value as AnalyticsPreset)}
            className="h-10 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
          >
            {PRESETS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        {preset === 'custom' && (
          <>
            <div className="flex flex-col gap-1">
              <label htmlFor="analytics-start" className="text-xs font-medium text-[var(--text-secondary)]">
                Start Date
              </label>
              <input
                id="analytics-start"
                type="date"
                value={customStart}
                onChange={(e) => onCustomDatesChange(e.target.value, customEnd)}
                className="h-10 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="analytics-end" className="text-xs font-medium text-[var(--text-secondary)]">
                End Date
              </label>
              <input
                id="analytics-end"
                type="date"
                value={customEnd}
                max={new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })}
                onChange={(e) => onCustomDatesChange(customStart, e.target.value)}
                className="h-10 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
              />
            </div>
          </>
        )}

        {interval && onIntervalChange && (
          <div className="flex flex-col gap-1">
            <label htmlFor="analytics-interval" className="text-xs font-medium text-[var(--text-secondary)]">
              Interval
            </label>
            <select
              id="analytics-interval"
              value={interval}
              onChange={(e) => onIntervalChange(e.target.value as 'DAILY' | 'WEEKLY' | 'MONTHLY')}
              className="h-10 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
            >
              <option value="DAILY">Daily</option>
              <option value="WEEKLY">Weekly</option>
              <option value="MONTHLY">Monthly</option>
            </select>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="ghost" onClick={onReset} leftIcon={<RotateCcw className="h-3.5 w-3.5" />}>
          Reset
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={onRefresh}
          isLoading={isRefreshing}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
        >
          Refresh
        </Button>
        {onExport && (
          <Button
            size="sm"
            variant="secondary"
            disabled={exportDisabled || privacyHidden}
            title={privacyHidden ? 'Reveal monetary values before exporting CSV' : undefined}
            onClick={onExport}
            leftIcon={<Download className="h-3.5 w-3.5" />}
          >
            Export CSV
          </Button>
        )}
      </div>
    </div>
  );
}
