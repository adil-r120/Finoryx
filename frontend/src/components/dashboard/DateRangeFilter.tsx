import type { DatePreset } from '@/types/account';
import { cn } from '@/utils/classNames';

interface DateRangeFilterProps {
  value: DatePreset;
  onChange: (preset: DatePreset) => void;
}

const OPTIONS: Array<{ value: DatePreset; label: string }> = [
  { value: '7d', label: '7D' },
  { value: '30d', label: '30D' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
];

export function DateRangeFilter({ value, onChange }: DateRangeFilterProps) {
  return (
    <div
      role="group"
      aria-label="Reporting period"
      className="inline-flex flex-wrap items-center rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
    >
      {OPTIONS.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            aria-pressed={active}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
              active
                ? 'bg-[#0F172A] text-white dark:bg-[#059669]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
