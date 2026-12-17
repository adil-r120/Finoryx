import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/utils/classNames';

interface FinancialSummaryCardProps {
  label: string;
  value: string;
  subtitle?: string;
  icon: ReactNode;
  accentClass?: string;
  isLoading?: boolean;
  isError?: boolean;
}

export function FinancialSummaryCard({
  label,
  value,
  subtitle,
  icon,
  accentClass = 'bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]',
  isLoading = false,
  isError = false,
}: FinancialSummaryCardProps) {
  return (
    <section className="flex flex-col justify-between rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between gap-3">
        <span className="truncate text-[13px] font-medium text-[var(--text-secondary)]">
          {label}
        </span>
        <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', accentClass)}>
          {icon}
        </span>
      </div>

      <div className="my-3">
        {isLoading ? (
          <Skeleton className="h-8 w-32" />
        ) : isError ? (
          <p className="text-sm font-medium text-[var(--status-danger)]">Unavailable</p>
        ) : (
          <p className="tabular-nums truncate text-[26px] font-bold tracking-tight text-[var(--text-primary)] sm:text-[30px]">
            {value}
          </p>
        )}
      </div>

      {subtitle && (
        <p className="truncate text-xs text-[var(--text-secondary)]">{subtitle}</p>
      )}
    </section>
  );
}
