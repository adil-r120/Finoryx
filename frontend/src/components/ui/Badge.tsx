import type { ReactNode } from 'react';
import { cn } from '@/utils/classNames';

export type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  success: 'bg-[var(--status-positive-soft)] text-[var(--status-positive)]',
  warning: 'bg-[var(--status-warning-soft)] text-[var(--status-warning)]',
  danger: 'bg-[var(--status-danger-soft)] text-[var(--status-danger)]',
  info: 'bg-[var(--status-info-soft)] text-[var(--status-info)]',
  neutral: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]',
};

export function Badge({ variant = 'neutral', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-semibold tracking-wide',
        variantClasses[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
